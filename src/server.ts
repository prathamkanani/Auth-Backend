// Why are we importing .js?
// 
// Because we're using TypeScript with NodeNext module resolution and compiling to native Node.js ESM.
// TypeScript understands that this import refers to the TypeScript source file during 
// compilation and preserves the .js specifier in the emitted JavaScript.
import { app } from "./app.js";
import { env } from "./config/env.js";
import { checkDatabaseConnection } from "./config/database-check.js";
import { pool } from "./config/database.js";
import { logger } from "./utils/logger.js";

async function startServer() {
  try {
    // Verify database connectivity before accepting requests.
    await checkDatabaseConnection();

    logger.info("Database connection successful");

    // Start the HTTP server only after DB is ready.
    const server = app.listen(env.PORT, () => {
      logger.info(`Server is running on port ${env.PORT}`);
    });

    let isShuttingDown = false;

    // Handle graceful shutdown on SIGINT and SIGTERM signals.
    const gracefulShutdown = async (signal: string) => {
      // Prevent multiple shutdown attempts
      if (isShuttingDown) return;

      isShuttingDown = true;

      logger.info({ signal }, "Received shutdown signal. Closing server...");

      // Stops the HTTP server from accepting new connections 
      // and invokes its callback when the server has closed.
      server.close(async (err: any) => {
        if (err) {
          logger.error({ err }, "Error occurred while closing the server");
          process.exit(1);
        }

        try {
          await pool.end(); // Close the database pool
          logger.info("Database connection closed");
          process.exit(0);
        } catch (dbErr) {
          logger.error({ dbErr }, "Error occurred while closing the database connection");
          process.exit(1);
        }
      });
    };

    // Commonly received when we press Ctrl+C in a terminal.
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));

    // Commonly used by deployment and process-management systems to request termination.
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  } catch (error) {
    logger.fatal(
      { err: error },
      "Application startup failed"
    );
    await pool.end(); // Close the database pool before exiting
    process.exit(1);
  }
}

void startServer();