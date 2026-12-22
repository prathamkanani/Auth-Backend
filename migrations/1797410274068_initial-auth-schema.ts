import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

// A. Why create users first?
// 
// Because the other tables reference it.
//
// B. Why create user_roles after roles?
//
// Because user_roles references both:
//
// C. Why insert the roles in the same migration?
//
// The application expects a default role to exist when we register a user.
export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.sql(`
        -- 1. Users
        CREATE TABLE IF NOT EXISTS users (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            password_hash TEXT NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT TRUE,
            email_verified_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW(),

            CONSTRAINT users_name_not_empty CHECK (length(trim(name)) > 0)
        );

        CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email));

        -- 2. Sessions
        CREATE TABLE IF NOT EXISTS sessions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            refresh_token_hash TEXT NOT NULL UNIQUE,
            expires_at TIMESTAMPTZ NOT NULL,
            revoked_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE INDEX sessions_user_id_idx ON sessions(user_id);

        CREATE INDEX session_expires_at_idx ON sessions(expires_at);

        -- 3. EMAIL VERIFICATION TOKENS
        CREATE TABLE IF NOT EXISTS email_verification_tokens (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TIMESTAMPTZ NOT NULL,
            used_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX email_verification_tokens_user_id_idx ON email_verification_tokens(user_id);

        -- 4. PASSWORD RESET TOKENS
        CREATE TABLE IF NOT EXISTS password_reset_tokens (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TIMESTAMPTZ NOT NULL,
            used_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS password_reset_tokens_user_id_idx ON password_reset_tokens(user_id);

        -- 5. ROLES
        CREATE TABLE IF NOT EXISTS roles (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL UNIQUE,
            description TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );

        -- 6. USER ROLES
        CREATE TABLE IF NOT EXISTS user_roles (
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
            PRIMARY KEY (user_id, role_id)
        );

        CREATE INDEX IF NOT EXISTS user_roles_role_id_idx ON user_roles(role_id);

        -- INITIAL ROLE DATA
        INSERT INTO roles (name, description) VALUES
            ('admin', 'Administrator role with full access'),
            ('moderator', 'Content Moderator role with limited access'),
            ('user', 'Regular user role with limited access');
    `);
}

// D. Why does down() drop tables in reverse order?
//
// Because tables with foreign-key dependencies cannot always be dropped in arbitrary order.
//
// For example, user_roles references users and roles.
// We therefore drop dependent tables first and their parent tables afterward.
// This is the reverse of the creation order.
export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.sql(`
        DROP TABLE IF EXISTS user_roles;

        DROP TABLE IF EXISTS password_reset_tokens;

        DROP TABLE IF EXISTS email_verification_tokens;;

        DROP TABLE IF EXISTS sessions;

        DROP TABLE IF EXISTS roles;

        DROP TABLE IF EXISTS users;
    `);
}
