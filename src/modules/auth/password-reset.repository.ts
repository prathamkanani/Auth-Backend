import type { PoolClient } from "pg";

export async function createPasswordResetToken(
    client: PoolClient,
    userId: string,
    tokenHash: string,
    expiresAt: Date
): Promise<void> {
    await client.query(
        `
            UPDATE password_reset_tokens
            SET used_at = NOW()
            WHERE user_id = $1
            AND used_at IS NULL
       `, [userId]
    );

    await client.query(
        `
            INSERT INTO password_reset_tokens (
            user_id,
            token_hash,
            expires_at
            ) VALUES ($1, $2, $3)
        `, [userId, tokenHash, expiresAt]
    );
}

export async function consumePasswordResetToken(
    client: PoolClient,
    tokenHash: string
): Promise<string | null> {
    const result = await client.query<{ user_id: string }>(
        `
            UPDATE password_reset_tokens
            SET used_at = NOW()
            WHERE token_hash = $1
            AND used_at IS NULL
            AND expires_at > NOW()
            RETURNING user_id
        `, [tokenHash]
    );

    return result.rows[0]?.user_id ?? null;
}

export async function updateUserPassword(
    client: PoolClient,
    userId: string,
    passwordHash: string,
): Promise<void> {
    await client.query(
        `
            UPDATE users
            SET password_hash = $1,
                updated_at = NOW()
            WHERE id = $2
        `, [passwordHash, userId]
    );
}