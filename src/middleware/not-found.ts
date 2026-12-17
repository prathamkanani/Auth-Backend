import { RequestHandler } from "express";

// A. Handle unknown routes
export const notFoundHandler: RequestHandler = (req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "The requested resource was not found" } });
};