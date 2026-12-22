import { hashPassword, verifyPassword } from "../../utils/password.js";
import { CreatedUser, createUser, findUserByEmail } from "./auth.repository.js";
import { LoginInput, RegisterInput } from "./auth.schema.js";
import { createAccessToken } from "../../utils/jwt.js";
import { env } from "../../config/env.js";
import { generateRefreshToken, hashRefreshToken } from "../../utils/refresh-token.js";
import { pool } from "../../config/database.js";
import { createSession, findSessionByTokenHash, isUserActive, revokeAllUserSessions, revokeSessionByTokenHash, rotateSessionToken } from "../sessions/session.repository.js";
import { issueVerificationEmail } from "./email-verification.service.js";

export class AppError extends Error {
    constructor(
        public statusCode: number,
        public code: string,
        message: string
    ) {
        super(message);
        this.name = "AppError";
    }
}

export async function registerUser(input: RegisterInput): Promise<CreatedUser> {
    // 1. Normalize the email.
    const normalizedInput = {
        ...input,
        email: input.email.toLowerCase()
    };

    // 2. Hash the password.
    const passwordHash = await hashPassword(normalizedInput.password);

    // 3. Create the user and assign the default role.
    let createdUser: CreatedUser;
    try {
        // A. Why didn't we check whether the email exists before inserting?
        //
        // Race conditions can occur in a concurrent environment. If two requests try to register the same email simultaneously, 
        // both might pass the existence check and attempt to insert, leading to a unique constraint violation. 
        // By relying on the database's unique constraint, we ensure data integrity and handle such cases gracefully.
        createdUser = await createUser(normalizedInput, passwordHash);
    } catch (error: any) {
        // Handle unique constraint violation for email.
        // "23505" is the PostgreSQL error code for unique violation.
        if (error !== null && "code" in error && error.code === "23505") {
            // We translate the database error into an application-level error.
            throw new AppError(
                409,
                "EMAIL_ALREADY_EXISTS",
                "The provided email is already registered."
            );
        }
        throw error;
    }

    // 4. Send an email verification link.
    await issueVerificationEmail(createdUser.id, createdUser.email);

    return createdUser;
}

export async function loginUser(input: LoginInput) {
    // 1. Normalize the email.
    const normalizedEmail = input.email.trim().toLowerCase();

    // 2. Find the user with this email.
    const user = await findUserByEmail(normalizedEmail);

    // 3. Reject non-existent accounts.
    // We don't return something like "User does not exist" as it would reveal
    // whether an email address is registered. This is called account enumeration.
    //
    // An attacker could repeatedly submit email addresses
    // and discover which ones belong to registered accounts.
    //
    // Instead, we return same generic message for both cases.
    if (!user) {
        throw new AppError(
            401,
            "INVALID_CREDENTIALS",
            "Invalid email or password"
        );
    }

    // 4. Verify the submitted password.
    const passwordMatch = await verifyPassword(input.password, user.password_hash);

    if (!passwordMatch) {
        throw new AppError(
            401,
            "INVALID_CREDENTIALS",
            "Invalid email or password"
        );
    }

    // 5. Check whether the account is active.
    if (!user.is_active) {
        throw new AppError(
            401,
            "INVALID_CREDENTIALS",
            "Invalid email or password"
        );
    }

    // 6. Create an access token for the authenticated user.
    const accessToken = await createAccessToken(user.id);

    // 7. Create a refresh token.
    const refreshToken = generateRefreshToken();

    // 8. Hash the generated refresh token.
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const expiresAt = new Date(
        Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
    );

    // 9. Create the session in PostgreSQL.
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 10. Create the user session storing it in the database.
        await createSession(client, user.id, refreshTokenHash, expiresAt);

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }

    // 11. Return a safe user representation.
    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            emailVerified: user.email_verified_at !== null,
        },
        accessToken,
        refreshToken,
        expiresIn: env.ACCESS_TOKEN_TTL_SECONDS
    };
}

export async function refreshSession(incomingRefreshToken: string) {
    const oldRefreshToken = hashRefreshToken(incomingRefreshToken);

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Find and lock the existing session.
        const session = await findSessionByTokenHash(client, oldRefreshToken);

        if (!session) {
            throw new AppError(
                401,
                "INVALID_REFRESH_TOKEN",
                "Refresh token is invalid"
            );
        }

        // 2. Check session revocation.
        if (session.revoked_at !== null) {
            throw new AppError(
                401,
                "INVALID_REFRESH_TOKEN",
                "Refresh token is invalid"
            );
        }

        // 3. Check session expiration.
        if (new Date(session.expires_at).getTime() <= Date.now()) {
            throw new AppError(
                401,
                "REFRESH_TOKEN_EXPIRED",
                "Refresh token has expired"
            );
        }

        // 4. Ensure the user account is active.
        const isActive = await isUserActive(client, session.user_id);

        if (!isActive) {
            throw new AppError(
                401,
                "INVALID_REFRESH_TOKEN",
                "Refresh token is invalid"
            );
        }

        // 5. Generate replacement tokens.
        const newAccessToken = await createAccessToken(session.user_id);

        const newRefreshToken = generateRefreshToken();

        const newRefreshTokenHash = hashRefreshToken(newRefreshToken);

        const newExpiresAt = new Date(
            Date.now() +
            env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000
        );

        // 6. Replace the old refresh-token hash.
        await rotateSessionToken(client, session.id!, newRefreshTokenHash, newExpiresAt);

        // 7. Commit the transaction.
        await client.query("COMMIT");

        return {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
            expiresIn: env.ACCESS_TOKEN_TTL_SECONDS
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function logoutSession(refreshToken: string): Promise<void> {
    const tokenHash = hashRefreshToken(refreshToken);

    const client = await pool.connect();

    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        await revokeSessionByTokenHash(client, tokenHash);

        await client.query("COMMIT");
        transactionStarted = false;
    } catch (error) {
        if (transactionStarted) await client.query("ROLLBACK");

        throw error;
    } finally {
        client.release();
    }
}

export async function logoutAllSessions(userId: string) {
    const client = await pool.connect();

    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        await revokeAllUserSessions(client, userId);

        await client.query("COMMIT");
        transactionStarted = false;
    } catch (error) {
        if (transactionStarted) await client.query("ROLLBACK");

        throw error;
    } finally {
        client.release();
    }
}