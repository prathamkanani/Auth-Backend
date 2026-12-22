import { pool } from "../../config/database.js";
import { env } from "../../config/env.js";
import { sendEmail } from "../../services/email.service.js";
import { passwordResetEmailTemplate } from "../../services/email.template.js";
import { generateOneTimeToken, hashOneTimeToken } from "../../utils/one-time-token.js";
import { hashPassword } from "../../utils/password.js";
import { revokeAllUserSessions } from "../sessions/session.repository.js";
import { findUserByEmail } from "./auth.repository.js";
import { AppError } from "./auth.service.js";
import { consumePasswordResetToken, createPasswordResetToken, updateUserPassword } from "./password-reset.repository.js";

export async function requestPasswordReset(
    email: string
): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await findUserByEmail(normalizedEmail);

    if (!user || !user.is_active) {
        return;
    }

    const token = generateOneTimeToken();
    const tokenHash = hashOneTimeToken(token);

    const expiresAt = new Date(
        Date.now() +
        env.PASSWORD_RESET_TTL_MINUTES * 60 * 1000
    );

    const client = await pool.connect();

    let transactionStarted = false;


    try {
        await client.query("BEGIN");
        transactionStarted = true;

        await createPasswordResetToken(
            client,
            user.id,
            tokenHash,
            expiresAt
        );

        await client.query("COMMIT");
        transactionStarted = false;
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK");
        }
        throw error;
    } finally {
        client.release();
    }

    const resetUrl =
        `${env.CLIENT_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`;

    await sendEmail(
        user.email,
        "Reset your password",
        passwordResetEmailTemplate(resetUrl)
    );
}

export async function resetPassword(
    token: string,
    newPassword: string
): Promise<void> {
    const tokenHash = hashOneTimeToken(token);

    // Expensive password hashing happens before the transaction.
    const passwordHash = await hashPassword(newPassword);

    const client = await pool.connect();

    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        const userId = await consumePasswordResetToken(
            client,
            tokenHash
        );

        if (!userId) {
            throw new AppError(
                400,
                "INVALID_RESET_TOKEN",
                "Password reset token is invalid or expired"
            );
        }

        await updateUserPassword(
            client,
            userId,
            passwordHash
        );

        await revokeAllUserSessions(
            client,
            userId
        );

        await client.query("COMMIT");
        transactionStarted = false;
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK");
        }
        throw error;
    } finally {
        client.release();
    }
}