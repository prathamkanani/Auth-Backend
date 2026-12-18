import { PoolClient } from "pg";

export interface Session {
    id: string;
    user_id: string;
    refresh_token_hash: string;
    expires_at: Date;
    revoked_at: Date | null;
}

export async function createSession(
    client: PoolClient,
    userId: string,
    refreshTokenHash: string,
    expiresAt: Date
): Promise<void> {
    await client.query(
        `INSERT INTO sessions (
        user_id, 
        refresh_token_hash, 
        expires_at
        ) 
        VALUES ($1, $2, $3)`,
        [userId, refreshTokenHash, expiresAt]
    );
}

export async function findSessionByTokenHash(
    client: PoolClient,
    tokenHash: string
): Promise<Session | null> {
    // [#] LEARNING:
    // It locks the selected database row until the current transaction finishes.
    //
    // Why do we need this?
    //
    // Imagine two refresh requests arrive almost simultaneously using the same refresh token.
    // Both requests might successfully use the same old token.
    //
    // This violates our rotation rule.
    // With SELECT ... FOR UPDATE, one transaction obtains the row lock first. The other waits.
    const result = await client.query<Session>(
        `SELECT
            id,
            user_id,
            refresh_token_hash,
            expires_at,
            revoked_at
         FROM sessions
         WHERE refresh_token_hash = $1
         FOR UPDATE
        `, [tokenHash]
    );

    return result.rows[0] ?? null;
}

export async function rotateSessionToken(
    client: PoolClient,
    sessionId: string,
    newTokenHash: string,
    newExpiresAt: Date
): Promise<void> {
    await client.query(
        `UPDATE sessions
         SET
            refresh_token_hash = $1,
            expires_at = $2,
            updated_at = NOW()
         WHERE id = $3
        `, [newTokenHash, newExpiresAt, sessionId]
    );
}

export async function isUserActive(
    client: PoolClient,
    userId: string
): Promise<boolean> {
    const result = await client.query(
        `SELECT id
            FROM users
            WHERE id = $1
            AND is_active = TRUE
            LIMIT 1
        `, [userId]
    );

    return result.rowCount === 1;
}