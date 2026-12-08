// src/controllers/user.controller.ts
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/api-response';

export const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true, name: true, phone: true, email: true, role: true, avatar_url: true,
        clientProfile: { select: { points: true, member_tier: true } },
        courierProfile: { select: { vehicle: true, plate_number: true, is_on_shift: true, rating_avg: true } },
        wallet: { select: { balance: true } },
        addresses: { where: { is_default: true }, take: 1 },
      },
    });
    sendSuccess(res, 200, 'Profil berhasil diambil', user);
  } catch (error) { next(error); }
};

export const updateMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: { ...(name ? { name } : {}), ...(phone ? { phone } : {}) },
    });
    sendSuccess(res, 200, 'Profil tersimpan', { id: user.id, name: user.name, phone: user.phone });
  } catch (error) { next(error); }
};