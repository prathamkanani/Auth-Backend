import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import cors from "cors";
import { healthRouter } from "./routes/health.routes.js";
import { requestLogger } from "./middleware/request-logger.js";
import { notFoundHandler } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";
import { apiRouter } from "./routes/index.js";

export const app = express();

// Hide the Express technology header.
app.disable("x-powered-by");

// 1. Log incoming HTTP requests.
app.use(requestLogger);

// 2. Set security-related HTTP headers.
app.use(helmet());

// 3. Configure cross-origin access.
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// 4. Parse incoming JSON request bodies.
app.use(express.json());

// 5. Register application routes.
app.use("/health", healthRouter);

// 6. Register API routes.
app.use("/api", apiRouter);

// 7. Handle unknown routes.
app.use(notFoundHandler);

// 8. Handle errors (this should be the last middleware).
app.use(errorHandler);