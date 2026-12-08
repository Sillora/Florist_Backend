// src/controllers/owner-user.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as userService from '../services/owner-user.service';
import { updateUserRoleSchema, updateUserStatusSchema } from '../validations/owner.validation';
import { sendSuccess } from '../utils/api-response';

export const getUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await userService.getUsers(req.query);
    sendSuccess(res, 200, 'User berhasil diambil', data);
  } catch (error) { next(error); }
};

export const updateRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateUserRoleSchema.parse(req.body);
    const user = await userService.updateUserRole(req.params.id, data);
    sendSuccess(res, 200, 'Role user diperbarui', user);
  } catch (error) { next(error); }
};

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateUserStatusSchema.parse(req.body);
    const user = await userService.updateUserStatus(req.params.id, data);
    sendSuccess(res, 200, 'Status user diperbarui', user);
  } catch (error) { next(error); }
};

export const getStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await userService.getUserStats();
    sendSuccess(res, 200, 'Statistik user', stats);
  } catch (error) { next(error); }
};