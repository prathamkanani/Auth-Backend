import { Router } from "express";
import { getUserController } from "./user.controller.js";
import { authenticate } from "../../middleware/authenticate.js";

export const userRouter = Router();

// Adding the authentication middleware too.
userRouter.get("/me", authenticate, getUserController);