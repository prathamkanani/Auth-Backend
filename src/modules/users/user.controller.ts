import { Request, Response } from "express";

export async function getUserController(req: Request, res: Response) {
    const userId = req.user!.id;

    res.status(200).json({
        "message": "Current user retrieved successfully",
        user: {
            id: userId
        }
    });
}