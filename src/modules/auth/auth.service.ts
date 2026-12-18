import { email } from "zod";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { CreatedUser, createUser, findUserByEmail } from "./auth.repository.js";
import { LoginInput, RegisterInput } from "./auth.schema.js";
import { createAccessToken } from "../../utils/jwt.js";
import { env } from "../../config/env.js";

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
    try {
        // A. Why didn't we check whether the email exists before inserting?
        //
        // Race conditions can occur in a concurrent environment. If two requests try to register the same email simultaneously, 
        // both might pass the existence check and attempt to insert, leading to a unique constraint violation. 
        // By relying on the database's unique constraint, we ensure data integrity and handle such cases gracefully.
        return await createUser(normalizedInput, passwordHash);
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

    // 7. Return a safe user representation.
    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            emailVerified: user.email_verified_at !== null,
        },
        accessToken,
        expiresIn: env.ACCESS_TOKEN_TTL_SECONDS
    };
}