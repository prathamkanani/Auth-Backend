import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const authorization = req.headers.authorization;

        // 1. Check whether Authorization header exists.
        if (!authorization) {
            res.status(401).json({
                error: {
                    code: "AUTHENTICATION_REQUIRED",
                    message: "Authentication is required"
                }
            });
            return;
        }

        // 2. Extract Bearer token.
        //
        // The regular expression checks the expected Bearer format.
        // If the header is valid, match[1] contains the token itself.
        const match = authorization.match(/^Bearer ([^\s]+)$/i);

        if (!match) {
            res.status(401).json({
                error: {
                    code: "INVALID_AUTHORIZATION_HEADER",
                    message: "Invalid authorization header"
                }
            });
            return;
        }

        const token = match[1];

        // 3. Verify JWT
        const { userId } = await verifyAccessToken(token);

        // 4. Attach authenticated user to request.
        req.user = {
            id: userId
        }

        // 5. Continue to the next middleware/controller.
        next();
    } catch (error) {
        res.status(401).json({
            error: {
                code: "INVALID_OR_EXPIRED_TOKEN",
                message: "Authentication failed"
            }
        });
    }
}