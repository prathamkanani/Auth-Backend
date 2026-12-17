import { Router } from "express";
import { pool } from "../config/database.js";

export const healthRouter = Router();

// A. Liveness check
healthRouter.get("/live", (_, res) => {
    res.status(200).json({ status: "alive" });
});

// B. Readiness check
healthRouter.get("/ready", async (_, res) => {
    try {
        await pool.query("SELECT 1"); // Check database connectivity
        res.status(200).json({ status: "ready", database: "connected" });
    } catch (error) {
        res.status(500).json({ status: "not ready", database: "unavailable" });
    }
});

// C. Health version
healthRouter.get("/version", (_, res) => {
    res.status(200).json({ version: "v1" })
});