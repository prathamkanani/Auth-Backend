import { pool } from "../../config/database.js";

export async function userHasPermission(
    userId: string,
    permissionName: string
): Promise<boolean> {
    const result = await pool.query(
        `
        SELECT EXISTS (
            SELECT 1
            FROM user_roles ur
            JOIN roles r
                ON r.id = ur.role_id
            JOIN role_permissions rp
                ON rp.role_id = r.id
            JOIN permissions p
                ON p.id = rp.permission_id
            WHERE ur.user_id = $1
                AND p.name = $2
        ) AS allowed
      `, [userId, permissionName]
    );

    return result.rows[0].allowed;
}