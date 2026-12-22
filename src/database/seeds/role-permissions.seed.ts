import { PoolClient } from "pg";

export async function seedRolePermissions(client: PoolClient) {
    await client.query(`
        INSERT INTO role_permissions (role_id, permission_id)

        SELECT r.id, p.id
        FROM roles r
        CROSS JOIN permissions p

        WHERE
            (
                r.name = 'user'
                AND p.name IN (
                    'profile:read',
                    'profile:update'
                )
            )
            OR
            (
                r.name = 'moderator'
                AND p.name IN (
                    'profile:read',
                    'profile:update',
                    'posts:delete'
                )
            )
            OR
            (
                r.name = 'admin'
                AND p.name IN (
                    'profile:read',
                    'profile:update',
                    'users:read',
                    'users:delete',
                    'posts:delete',
                    'roles:assign'
                )
            )

        ON CONFLICT (role_id, permission_id) DO NOTHING;
    `);

    console.log('Role permissions seeded successfully');
}