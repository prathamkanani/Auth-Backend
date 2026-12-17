import { performance } from "node:perf_hooks";
import { hashPassword } from "./utils/password.js";

async function benchmark() {
    const password = "StrongPassword123!";

    const start = performance.now();

    await hashPassword(password);

    const end = performance.now();

    console.log(
        `Hashing took ${(end - start).toFixed(2)} ms`
    );
}

void benchmark();