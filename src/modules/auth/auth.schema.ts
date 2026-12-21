import z from "zod";

export const registerSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters long").max(100, "Name must be at most 100 characters long"),
    email: z.email("Invalid email address").max(100, "Email must be at most 100 characters long"),
    password: z.string().min(6, "Password must be at least 6 characters long").max(100, "Password must be at most 100 characters long"),
    confirmPassword: z.string().min(6, "Confirm Password must be at least 6 characters long").max(100, "Confirm Password must be at most 100 characters long"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"]
});

// Instead of manually writing a TypeScript interface separately,
// Zod derives the TypeScript type from the validation schema.
//
// Conceptually, this is similar to
// type RegisterInput = {
//     name: string;
//     email: string;
//     password: string;
// };
export type RegisterInput = Omit<z.infer<typeof registerSchema>, "confirmPassword">;

export const loginSchema = z.object({
    email: z.email("Invalid email address").max(100, "Email must be at most 100 characters long"),
    password: z.string().min(1, "Password is required").max(100, "Password must be at most 100 characters long")
});

export type LoginInput = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1, "Refresh token is required")
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export const logoutSchema = z.object({
    refreshToken: z.string().min(1, "Refresh token is required")
});

export type LogoutInput = z.infer<typeof logoutSchema>;