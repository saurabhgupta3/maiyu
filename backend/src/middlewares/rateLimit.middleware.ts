import { Request, Response, NextFunction } from "express";

interface RateLimitEntry {
    count: number;
    resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attemptsByIp = new Map<string, RateLimitEntry>();

const pruneExpiredEntries = (now: number): void => {
    if (attemptsByIp.size <= 500) {
        return;
    }

    for (const [key, entry] of attemptsByIp.entries()) {
        if (entry.resetAt <= now) {
            attemptsByIp.delete(key);
        }
    }
};

export const unlockRateLimiter = (
    req: Request,
    res: Response,
    next: NextFunction,
): void => {
    const now = Date.now();
    pruneExpiredEntries(now);

    const clientKey = req.ip || req.socket.remoteAddress || "unknown";
    const existing = attemptsByIp.get(clientKey);

    if (!existing || existing.resetAt <= now) {
        attemptsByIp.set(clientKey, {
            count: 1,
            resetAt: now + WINDOW_MS,
        });
        next();
        return;
    }

    if (existing.count >= MAX_ATTEMPTS) {
        const retryAfterSeconds = Math.max(
            1,
            Math.ceil((existing.resetAt - now) / 1000),
        );
        res.setHeader("Retry-After", String(retryAfterSeconds));
        res.status(429).json({
            success: false,
            message: "Too many password attempts. Please try again later.",
        });
        return;
    }

    existing.count += 1;
    next();
};
