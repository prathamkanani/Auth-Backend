import { Request, Response, NextFunction } from "express";
import { forgotPasswordSchema, loginSchema, logoutSchema, refreshTokenSchema, registerSchema, resetPasswordSchema } from "./auth.schema.js";
import { loginUser, logoutAllSessions, refreshSession, registerUser } from "./auth.service.js";
import { logoutSession } from "./auth.repository.js";
import { issueVerificationEmail } from "./email-verification.service.js";
import { requestPasswordReset, resetPassword } from "./password-reset.service.js";

export async function registerController(req: Request, res: Response, next: NextFunction) {
    try {
        // 1. Validate the request body.
        const validationResult = registerSchema.safeParse(req.body);

        if (!validationResult.success) {
            // If validation fails, respond with a 400 Bad Request and the validation errors.
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid registration details",
                    details: validationResult.error.issues.map(issue => ({
                        path: issue.path.join("."),
                        message: issue.message
                    }))
                }
            });
        }

        // 2. Strip confirmPassword before passing data to the database
        const { confirmPassword, ...userData } = validationResult.data;

        // 2. Register the user using the validated input.
        const createdUser = await registerUser(userData);

        // 3. Send an email verification link.
        await issueVerificationEmail(createdUser.id, createdUser.email);

        // 4. Respond with the created user details (excluding sensitive information).
        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: createdUser.id,
                username: createdUser.name,
                email: createdUser.email,
                emailVerified: createdUser.email_verified_at !== null,
                createdAt: createdUser.created_at
            }
        });
    } catch (error) {
        // Pass the error to the next middleware (error handler).
        next(error);
    }
}

export async function loginController(req: Request, res: Response, next: NextFunction) {
    try {
        // 1. Validate the request body.
        const validationResult = loginSchema.safeParse(req.body);

        if (!validationResult.success) {
            // If validation fails, respond with a 400 Bad Request and the validation errors.
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid login details",
                    details: validationResult.error.issues.map(issue => ({
                        path: issue.path.join("."),
                        message: issue.message
                    }))
                }
            });
        }

        // 2. Find the user by the email and get the result.
        const result = await loginUser(validationResult.data);

        // 3. Respond with the logged in user details (excluding sensitive information).
        //
        // Why 200 instead of 201?
        //
        // Because login doesn't create a new user resource. It verifies existing credentials.
        return res.status(200).json({
            message: "User logged in successfully",
            tokenType: "Bearer",
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            expiresIn: result.expiresIn,
            user: result.user
        });
    } catch (err) {
        // Pass the error to the next middleware (error handler).
        next(err);
    }
}

export async function refreshTokenController(req: Request, res: Response, next: NextFunction) {
    try {
        // 1. Validate the request body.
        const validationResult = refreshTokenSchema.safeParse(req.body);

        if (!validationResult.success) {
            // If validation fails, respond with a 400 Bad Request and the validation errors.
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid refresh token",
                    details: validationResult.error.issues.map(issue => ({
                        path: issue.path.join("."),
                        message: issue.message
                    }))
                }
            });
        }

        // 2. Find the session by refresh token hash.
        const result = await refreshSession(validationResult.data.refreshToken);

        return res.status(200).json({
            message: "Tokens refreshed successfully",
            tokenType: "Bearer",
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
            expiresIn: result.expiresIn
        });
    } catch (error) {
        next(error);
    }
}

export async function logoutController(req: Request, res: Response, next: NextFunction) {
    try {
        // 1. Validate the request body.
        const validationResult = logoutSchema.safeParse(req.body);

        if (!validationResult.success) {
            // If validation fails, respond with a 400 Bad Request and the validation errors.
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid logout request",
                    details: validationResult.error.issues.map(issue => ({
                        path: issue.path.join("."),
                        message: issue.message
                    }))
                }
            });
        }

        await logoutSession(validationResult.data.refreshToken);

        // 204 No Content means:
        // The server successfully processed the request and has no response body to send.
        return res.status(204).send();
    } catch (error) {
        next(error);
    }
}

export async function logoutAllController(req: Request, res: Response, next: NextFunction) {
    try {
        if (!req.user) {
            return res.status(401).json({
                error: {
                    code: "UNAUTHENTICATED",
                    message: "Authentication required"
                }
            });
        }

        await logoutAllSessions(req.user.id);

        return res.status(204).send();
    } catch (error) {
        next(error);
    }
}

export async function forgotPasswordController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const validation = forgotPasswordSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid password reset request"
                }
            });
        }

        await requestPasswordReset(validation.data.email);

        // 202 Accepted tells the client that the request has been accepted for processing.
        return res.status(202).json({
            message: "A password reset email will be sent"
        });
    } catch (error) {
        next(error);
    }
}

export async function resetPasswordController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const validation = resetPasswordSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid password reset request"
                }
            });
        }

        await resetPassword(
            validation.data.token,
            validation.data.newPassword
        );

        return res.status(200).json({
            message: "Password reset successfully. Please log in again."
        });
    } catch (error) {
        next(error);
    }
}