import { Router } from "express";
import { loginController, logoutAllController, logoutController, refreshTokenController, registerController } from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";

export const authRouter = Router();

authRouter.post("/register", registerController);

authRouter.post("/login", loginController);

authRouter.post("/refresh", refreshTokenController);

authRouter.post("/logout", logoutController);

authRouter.post("/logout-all", authenticate, logoutAllController);