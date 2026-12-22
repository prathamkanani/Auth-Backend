import { PoolClient } from "pg";

export async function createVerificationToken(
    client: PoolClient,
    userId: string,
    tokenHash: string,
    expiresAt: Date
): Promise<void> {
    await client.query(
        `
            UPDATE email_verification_tokens
            SET used_at = NOW()
            WHERE user_id = $1
                AND used_at IS NULL    
        `, [userId]
    );

    await client.query(
        `
            INSERT INTO email_verification_tokens (
                user_id, token_hash, expires_at
            )
            VALUES ($1, $2, $3)
        `, [userId, tokenHash, expiresAt]
    );
}

export async function consumeVerificationToken(
    client: PoolClient,
    tokenHash: string
) {
    const result = await client.query<{ user_id: string }>(
        `
            UPDATE email_verification_tokens
            SET used_at = NOW()
            WHERE token_hash = $1
                AND used_at IS NULL
                AND expires_at > NOW()
            RETURNING user_id
        `, [tokenHash]
    );

    return result.rows[0]?.user_id ?? null;
}

export async function markUserEmailVerified(
    client: PoolClient,
    userId: string
): Promise<void> {
    await client.query(
        `
            UPDATE users
            SET email_verified_at = COALESCE(email_verified_at, NOW()),
                updated_at = NOW()
            WHERE id = $1
        `,
        [userId]
    );
}