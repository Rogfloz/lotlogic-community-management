import { Request, Response, NextFunction } from "express";
import { User } from "@workspace/db";

declare global {
  namespace Express {
    interface Request {
      user?: Omit<User, "passwordHash">;
      isAuthenticated: () => boolean;
    }
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const sessionUser = (req.session as any)?.user;
  if (sessionUser) {
    req.user = sessionUser;
    req.isAuthenticated = () => true;
  } else {
    req.isAuthenticated = () => false;
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated() || req.user?.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}
