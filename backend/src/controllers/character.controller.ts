import { Request, Response, NextFunction } from "express";
import { verifyCharacterPassword } from "../services/character.service.js";

export const unlockCharacterController = async (
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    try {
        const password = req.body?.password;

        if (
            typeof password !== "string" ||
            password.length === 0 ||
            password.length > 128
        ) {
            res.status(400).json({
                success: false,
                message: "Please enter a valid password.",
            });
            return;
        }

        const character = await verifyCharacterPassword(password);

        if (!character) {
            res.status(401).json({
                success: false,
                message: "Incorrect password.",
            });
            return;
        }

        res.status(200).json({
            success: true,
            character,
        });
    } catch (error) {
        next(error);
    }
};
