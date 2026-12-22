import { pool } from "../../config/database.js";
import { seedPermissions } from "./permissions.seed.js";
import { seedRolePermissions } from "./role-permissions.seed.js";
import { seedRoles } from "./roles.seed.js";

export async function runSeeds() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Execute seeds in dependency order.
        await seedRoles(client);
        await seedPermissions(client);
        await seedRolePermissions(client);

        await client.query('COMMIT');

        console.log('All database seeds executed successfully');

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Database seeding failed:', error);

        process.exitCode = 1;

    } finally {
        client.release();
        await pool.end();
    }
}

runSeeds();