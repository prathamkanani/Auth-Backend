import { Request, Response, NextFunction } from "express";
import { userHasPermission } from "../modules/auth/authorization.repository.js";

// This is an example of a higher-order function: a function that returns another function.
export async function requirePermission(permissionName: string) {
    return async function permissionMiddleware(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            if (!req.user) {
                return res.status(401).json({
                    error: {
                        code: "UNAUTHENTICATED",
                        message: "Authentication required"
                    }
                });
            }

            const allowed = await userHasPermission(req.user.id, permissionName);

            if (!allowed) {
                return res.status(403).json({
                    error: {
                        code: "FORBIDDEN",
                        message: "You do not have permission to perform this action"
                    }
                });
            }

            next();
        } catch (error) {
            next(error);
        }
    }
}