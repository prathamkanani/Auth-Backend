import { Router } from "express";
import { loginController, refreshTokenController, registerController } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", registerController);

authRouter.post("/login", loginController);

authRouter.post("/refresh", refreshTokenController);