import { argon2id, hash, verify } from "argon2";

const ARGON_OPTIONS = {
    type: argon2id as 2,
    // Memory cost is measured in KiB (64 Mb).
    memoryCost: 2 ** 16,

    // Number of iterations
    timeCost: 3,

    // Number of threads
    parallelism: 1,
}

export async function hashPassword(password: string): Promise<string> {
    return hash(password, ARGON_OPTIONS);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return verify(hashedPassword, password);
}