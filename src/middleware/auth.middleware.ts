// src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/api-error';

// Definisikan payload JWT sesuai schema User BLOOMMANAGE
export interface JwtPayload {
  id: string; // UUID
  role: 'OWNER' | 'KURIR' | 'CLIENT';
  email?: string;
}

// Module Augmentation: Menambahkan 'user' ke Request bawaan Express
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Token tidak ditemukan atau format salah');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    
    if (!decoded.id || !decoded.role) {
      throw new ApiError(401, 'Format token tidak valid');
    }

    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) return next(new ApiError(401, 'Token kadaluarsa'));
    if (error instanceof jwt.JsonWebTokenError) return next(new ApiError(401, 'Token tidak valid'));
    next(error);
  }
};