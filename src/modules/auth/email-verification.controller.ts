import { Request, Response, NextFunction } from "express";
import { resendVerificationSchema, verifyEmailSchema } from "./auth.schema.js";
import { resendVerificationEmail, verifyEmail } from "./email-verification.service.js";

export async function verifyEmailController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const validationResult = verifyEmailSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid verification request"
                }
            });
        }

        await verifyEmail(validationResult.data.token);

        return res.status(200).json({
            message: "Email verified successfully"
        });
    } catch (error) {
        next(error);
    }
}

export async function resendVerificationController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const validationResult = resendVerificationSchema.safeParse(req.body);

        if (!validationResult.success) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Invalid verification request"
                }
            });
        }

        await resendVerificationEmail(validationResult.data.email);

        return res.status(200).json({
            message: "A verification email will be sent!"
        });
    } catch (error) {
        next(error);
    }
}