import { pool } from "../../config/database.js";
import { hashRefreshToken } from "../../utils/refresh-token.js";
import { revokeSessionByTokenHash } from "../sessions/session.repository.js";
import { RegisterInput } from "./auth.schema.js";

export interface CreatedUser {
    id: string;
    name: string;
    email: string;
    email_verified_at: Date | null;
    created_at: Date;
}

export async function createUser(input: Omit<RegisterInput, "confirmPassword">, passwordHash: string): Promise<CreatedUser> {
    // We used .connect() instead of .query() to ensure a
    // transaction must execute on the same PostgreSQL connection.
    const client = await pool.connect();

    try {
        // 1. Insert the new user.
        const userResult = await client.query<CreatedUser>(
            // RETURNING already returns the selected columns, so we don't need to query the user again. 
            `INSERT INTO users(name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, email_verified_at, created_at`,
            [input.name, input.email, passwordHash]
        );

        const user = userResult.rows[0];

        // 2. Find the default role.
        const roleResult = await client.query<{ id: string; }>(
            `SELECT id FROM roles WHERE name = $1`,
            ["user"]
        );

        const role = roleResult.rows[0];

        if (!role) {
            throw new Error("Default user role is not configured.");
        }

        // 3. Assign the default role to the new user.
        await client.query(
            `INSERT INTO user_roles(user_id, role_id) VALUES ($1, $2)`,
            [user.id, role.id]
        );

        // 4. Commit both operations.
        await client.query("COMMIT");

        return user;
    } catch (error) {
        // Undo any changes made during the transaction if an error occurs.
        await client.query("ROLLBACK");
        throw error;
    } finally {
        // Always return the connection to the pool.
        // 
        // We must release the acquired database connection
        // whether the transaction succeeds or fails.
        client.release();
    }
}

export interface LoginUser {
    id: string;
    name: string;
    email: string;
    password_hash: string
    email_verified_at: Date | null;
    is_active: boolean
    created_at: Date;
}

export async function findUserByEmail(email: string): Promise<LoginUser | null> {
    const result = pool.query<LoginUser>(
        `
            SELECT
                id,
                name,
                email,
                password_hash,
                email_verified_at,
                is_active,
                created_at
            FROM users
            WHERE LOWER(email) = $1
            LIMIT 1;  
        `, [email]
    );

    return (await result).rows[0] ?? null;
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