import { hashPassword } from "../../utils/password.js";
import { CreatedUser, createUser } from "./auth.repository.js";
import { RegisterInput } from "./auth.schema.js";

export class AppError extends Error {
    constructor(
        public statusCode: number,
        public code: string,
        message: string
    ) {
        super(message);
        this.name = "AppError";
    }
}

export async function registerUser(input: RegisterInput): Promise<CreatedUser> {
    // 1. Normalize the email.
    const normalizedInput = {
        ...input,
        email: input.email.toLowerCase()
    };

    // 2. Hash the password.
    const passwordHash = await hashPassword(normalizedInput.password);

    // 3. Create the user and assign the default role.
    try {
        // A. Why didn't we check whether the email exists before inserting?
        //
        // Race conditions can occur in a concurrent environment. If two requests try to register the same email simultaneously, 
        // both might pass the existence check and attempt to insert, leading to a unique constraint violation. 
        // By relying on the database's unique constraint, we ensure data integrity and handle such cases gracefully.
        return await createUser(normalizedInput, passwordHash);
    } catch (error: any) {
        // Handle unique constraint violation for email.
        // "23505" is the PostgreSQL error code for unique violation.
        if (error !== null && "code" in error && error.code === "23505") {
            // We translate the database error into an application-level error.
            throw new AppError(
                409,
                "EMAIL_ALREADY_EXISTS",
                "The provided email is already registered."
            );
        }
        throw error;
    }
}