import { Router } from "express";
import { forgotPasswordController, loginController, logoutAllController, logoutController, refreshTokenController, registerController, resetPasswordController } from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";
import { resendVerificationController, verifyEmailController } from "./email-verification.controller.js";

export const authRouter = Router();

authRouter.post("/register", registerController);

authRouter.post("/login", loginController);

authRouter.post("/refresh", refreshTokenController);

authRouter.post("/logout", logoutController);

authRouter.post("/logout-all", authenticate, logoutAllController);

authRouter.post("/verify-email", verifyEmailController);

authRouter.post("/resend-verification", resendVerificationController);

authRouter.post("/forgot-password", forgotPasswordController);

authRouter.post("/reset-password", resetPasswordController);