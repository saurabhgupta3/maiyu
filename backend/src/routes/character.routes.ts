import { Router } from "express";
import { unlockCharacterController } from "../controllers/character.controller.js";
import { unlockRateLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();

router.post("/unlock", unlockRateLimiter, unlockCharacterController);

export default router;
