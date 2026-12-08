// src/middleware/authorize.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/api-error';

type AllowedRole = 'OWNER' | 'KURIR' | 'CLIENT';

export const authorize = (...allowedRoles: AllowedRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new ApiError(401, 'Anda harus login terlebih dahulu');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new ApiError(403, `Akses ditolak. Diperlukan role: ${allowedRoles.join(', ')}`);
    }
    next();
  };
};