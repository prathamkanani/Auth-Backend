import { pool } from "../../config/database.js";
import { env } from "../../config/env.js";
import { sendEmail } from "../../services/email.service.js";
import { verificationEmailTemplate } from "../../services/email.template.js";
import { generateOneTimeToken, hashOneTimeToken } from "../../utils/one-time-token.js";
import { findUserByEmail } from "./auth.repository.js";
import { AppError } from "./auth.service.js";
import { consumeVerificationToken, createVerificationToken, markUserEmailVerified } from "./email-verification.repository.js";

export async function issueVerificationEmail(
    userId: string,
    email: string
): Promise<void> {
    const token = generateOneTimeToken();
    const tokenHash = hashOneTimeToken(token);

    const expiresAt = new Date(
        Date.now() +
        env.EMAIL_VERIFICATION_TTL_HOURS * 60 * 60 * 1000
    );

    const client = await pool.connect();

    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        await createVerificationToken(client, userId, tokenHash, expiresAt);

        await client.query("COMMIT");
        transactionStarted = false;
    } catch (error) {
        if (transactionStarted) await client.query("ROLLBACK");

        throw error;
    } finally {
        client.release();
    }

    const verificationUrl = `${env.CLIENT_ORIGIN}/verify-email?token=${encodeURIComponent(token)}`;

    await sendEmail(email, "Verify your email address", verificationEmailTemplate(verificationUrl));
}

export async function resendVerificationEmail(
    email: string
): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await findUserByEmail(normalizedEmail);

    if (user && user.email_verified_at === null && user.is_active) {
        await issueVerificationEmail(user.id, user.email);
    }
}

export async function verifyEmail(
    token: string
) {
    const tokenHash = hashOneTimeToken(token);
    const client = await pool.connect();

    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        const userId = await consumeVerificationToken(
            client,
            tokenHash
        );

        if (!userId) {
            throw new AppError(
                400,
                "INVALID_VERIFICATION_TOKEN",
                "Verification token is invalid or expired"
            );
        }

        await markUserEmailVerified(client, userId);

        await client.query("COMMIT");
        transactionStarted = false;
    } catch (error) {
        if (transactionStarted) await client.query("ROLLBACK");

        throw error;
    } finally {
        client.release();
    }
}