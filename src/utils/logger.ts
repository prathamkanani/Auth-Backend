import pino from "pino";
import { env } from "process";

export const logger = pino({
    level: env.LOG_LEVEL,

    redact: {
        paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            "password",
            "password_hash",
            "refreshToken",
            "accessToken"
        ],

        censor: "[REDACTED]"
    }
});