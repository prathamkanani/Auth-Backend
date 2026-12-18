import { createHash, randomBytes } from "node:crypto";

// Generates a new random token.
export function generateRefreshToken(): string {
    return randomBytes(32).toString("base64url");
}

// Converts the token into a SHA-256 hash.
export function hashRefreshToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}