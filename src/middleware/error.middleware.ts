import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/api-error';
import { ZodError } from 'zod';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ success: false, message: 'Validasi input gagal', errors: err.errors });
  }
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }
  console.error('Unhandled Error:', err);
  return res.status(500).json({ success: false, message: 'Terjadi kesalahan internal pada server' });
};