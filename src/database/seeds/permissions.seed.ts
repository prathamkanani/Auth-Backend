import { PoolClient } from "pg";

const permissions = [
    'profile:read',
    'profile:update',
    'users:read',
    'users:delete',
    'posts:delete',
    'roles:assign',
];

export async function seedPermissions(client: PoolClient) {
    for (const permission of permissions) {
        await client.query(
            `
            INSERT INTO permissions (name)
            VALUES ($1)
            ON CONFLICT (name) DO NOTHING
        `, [permission]
        );
    }

    console.log('Permissions seeded successfully');
}