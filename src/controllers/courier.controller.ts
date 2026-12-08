// src/controllers/courier.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as courierService from '../services/courier.service';
import { 
  updateCourierProfileSchema, verifyCodeSchema, 
  submitPodSchema, reportIssueSchema 
} from '../validations/courier.validation';
import { sendSuccess } from '../utils/api-response';

export const toggleShift = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { is_online } = req.body;
    const result = await courierService.updateCourierStatus(req.user!.id, is_online);
    sendSuccess(res, 200, `Shift ${is_online ? 'ON' : 'OFF'}`, result);
  } catch (error) { next(error); }
};

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateCourierProfileSchema.parse(req.body);
    sendSuccess(res, 200, 'Profil kurir diperbarui', await courierService.updateCourierProfile(req.user!.id, data));
  } catch (error) { next(error); }
};

export const acceptOffer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await courierService.acceptOffer(req.params.id, req.user!.id);
    sendSuccess(res, 200, 'Operan diterima', order);
  } catch (error) { next(error); }
};

export const verifyCode = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = verifyCodeSchema.parse(req.body);
    sendSuccess(res, 200, 'Kode valid', await courierService.verifyHandoverCode(req.params.id, code));
  } catch (error) { next(error); }
};

export const submitPod = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = submitPodSchema.parse(req.body);
    const order = await courierService.submitPod(req.params.id, req.user!.id, data, req.file);
    sendSuccess(res, 200, 'Pengantaran selesai', order);
  } catch (error) { next(error); }
};

export const reportIssue = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = reportIssueSchema.parse(req.body);
    sendSuccess(res, 201, 'Kendala dilaporkan', await courierService.reportIssue(req.params.id, req.user!.id, data));
  } catch (error) { next(error); }
};

export const getStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    sendSuccess(res, 200, 'Statistik kurir', await courierService.getCourierStats(req.user!.id));
  } catch (error) { next(error); }
};