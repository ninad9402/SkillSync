import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

interface DecodedToken {
  id: string;
  iat: number;
  exp: number;
}

// Extend Express Request to carry user info and service-auth flag
declare global {
  namespace Express {
    interface Request {
      user?: { _id: string; [key: string]: any };
      isServiceCall?: boolean;
    }
  }
}

/**
 * Protect routes — verify the JWT from the main SkillSync server.
 * Mirrors the auth logic in `server/src/middleware/authMiddleware.ts`
 * but does NOT query the User collection (the notification service
 * only needs the user ID from the token).
 */
export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let token: string | undefined;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'secret'
      ) as DecodedToken;

      // Attach minimal user object — no DB lookup needed here
      req.user = { _id: decoded.id };
      next();
      return;
    } catch (error) {
      console.error('JWT verification failed:', error);
      res.status(401).json({ message: 'Not authorized, token failed' });
      return;
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

/**
 * Authenticate internal service-to-service calls via `x-service-key` header.
 * Falls through to JWT auth if the header is missing.
 */
export const serviceOrUserAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const serviceKey = req.headers['x-service-key'] as string | undefined;

  if (serviceKey) {
    if (serviceKey === process.env.SERVICE_API_KEY) {
      req.isServiceCall = true;
      next();
      return;
    }
    res.status(403).json({ message: 'Invalid service key' });
    return;
  }

  // No service key — fall back to JWT auth
  await protect(req, res, next);
};
