import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
    // INITIAL PERMISSIONS DATA
    pgm.sql(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id
        FROM roles r
        CROSS JOIN permissions p
        WHERE(
            r.name = 'user'
            AND p.name IN (
                'profile:read',
                'profile:update'
            )
        )
        OR(
            r.name = 'moderator'
            AND p.name IN (
                'profile:read',
                'profile:update',
                'posts:delete'
            )
        )
        OR(
            r.name = 'admin'
            AND p.name IN (
                'profile:read',
                'profile:update',
                'users:read',
                'users:delete',
                'posts:delete',
                'roles:assign'
            )
        );    
    `);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    // INITIAL PERMISSIONS DATA
    pgm.sql(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id
        FROM roles r
        CROSS JOIN permissions p
        WHERE(
            r.name = 'user'
            AND p.name IN (
                'profile:read',
                'profile:update'
            )
        )
        OR(
            r.name = 'moderator'
            AND p.name IN (
                'profile:read',
                'profile:update',
                'posts:delete'
            )
        )
        OR(
            r.name = 'admin'
            AND p.name IN (
                'profile:read',
                'profile:update',
                'users:read',
                'users:delete',
                'posts:delete',
                'roles:assign'
            )
        );    
    `);
}
