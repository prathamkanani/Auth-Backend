import { pool } from "./database.js";

export async function checkDatabaseConnection(): Promise<void> {
  try {
    // For simple independent check, we can just use pool.query instead of acquiring a client.
    const client = await pool.connect();
    await client.query("SELECT NOW()");
    client.release();
    console.log("Database connection successful");
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}