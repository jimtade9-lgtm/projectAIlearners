import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';
import { User } from '../models/User';

export interface AuthRequest extends Request {
  userId?: string;
}

export function requireAuth() {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : '';
      if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      const payload = jwt.verify(token, ENV.JWT_SECRET) as { userId: string };
      req.userId = payload.userId;
      next();
    } catch (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
  };
}

export async function getCurrentUser(req: AuthRequest) {
  if (!req.userId) return null;
  const user = await User.findById(req.userId);
  return user;
}