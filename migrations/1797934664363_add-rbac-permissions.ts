import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.createTable("permissions", {
        id: {
            type: "uuid",
            primaryKey: true,
            default: pgm.func("gen_random_uuid()")
        },
        name: {
            type: "varchar(100)",
            notNull: true,
            unique: true
        },
        description: {
            type: "text"
        },
        created_at: {
            type: "timestamptz",
            notNull: true,
            default: pgm.func("NOW()")
        }
    });

    pgm.createTable("role_permissions", {
        role_id: {
            type: "uuid",
            notNull: true,
            references: "roles",
            onDelete: "CASCADE"
        },
        permission_id: {
            type: "uuid",
            notNull: true,
            references: "permissions",
            onDelete: "CASCADE"
        }
    });

    pgm.addConstraint(
        "role_permissions",
        "role_permissions_pkey",
        {
            primaryKey: ["role_id", "permission_id"]
        }
    );
}

export async function down(pgm: MigrationBuilder): Promise<void> {
    pgm.dropTable("role_permissions");
    pgm.dropTable("permissions");
}
