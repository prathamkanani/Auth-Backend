import { createHash, randomBytes } from "node:crypto";

export function generateOneTimeToken(): string {
    // [#] LEARNING:
    // This generates 32 cryptographically secure random bytes.
    // Each byte contains 8 bits. Therefore: 256 bits.
    return randomBytes(32).toString("base64url");
}

export function hashOneTimeToken(token: string): string {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}