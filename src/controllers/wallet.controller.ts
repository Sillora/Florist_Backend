// src/controllers/wallet.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as walletService from '../services/wallet.service';
import { topupSchema, withdrawSchema } from '../validations/commerce.validation';
import { sendSuccess } from '../utils/api-response';

export const getWallet = async (req: Request, res: Response, next: NextFunction) => {
  try {
    sendSuccess(res, 200, 'Dompet berhasil diambil', await walletService.getWallet(req.user!.id));
  } catch (error) { next(error); }
};

export const topup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { amount } = topupSchema.parse(req.body);
    sendSuccess(res, 200, 'Saldo berhasil ditambahkan', await walletService.topup(req.user!.id, amount));
  } catch (error) { next(error); }
};

export const withdraw = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { amount } = withdrawSchema.parse(req.body);
    const wallet = await walletService.withdraw(req.user!.id, amount);
    sendSuccess(res, 200, 'Penarikan saldo berhasil diproses', wallet);
  } catch (error) { next(error); }
};