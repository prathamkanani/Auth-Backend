import { ErrorRequestHandler } from "express";
import { logger } from "../utils/logger.js";
import { AppError } from "../modules/auth/auth.service.js";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
    // Suppose a controller has already started sending a response when an error occurs.
    // We shouldn't attempt to send another response with a second status code and body.
    if (res.headersSent) {
        return next(err);
    };

    // Handle known application errors.
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message
            }
        });
    }

    // Handle malformed JSON request bodies.
    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
        return res.status(400).json({
            error: {
                code: "INVALID_JSON",
                message: "Malformed JSON request body"
            }
        });
    }

    // Log unexpected errors internally.
    logger.error({ err }, "An error occurred while processing the request")

    // Return a generic response to the client.
    res.status(500).json({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected error occurred while processing the request"
        }
    });
};