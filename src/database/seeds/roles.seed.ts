import { PoolClient } from "pg";

const roles = [
    { name: 'user' },
    { name: 'moderator' },
    { name: 'admin' },
];

export async function seedRoles(client: PoolClient) {
    for (const role of roles) {
        await client.query(
            `
            INSERT INTO roles (name)
            VALUES ($1)
            ON CONFLICT (name) DO NOTHING
        `, [role.name]
        );
    }

    console.log('Roles seeded successfully');
}