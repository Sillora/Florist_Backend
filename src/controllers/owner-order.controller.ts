// src/controllers/owner-order.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as orderService from '../services/owner-order.service';
import { updateOrderStatusSchema, updatePaymentStatusSchema } from '../validations/owner.validation';
import { sendSuccess } from '../utils/api-response';
import { ApiError } from '../utils/api-error';

const getStoreId = async (userId: string): Promise<string> => {
  const { prisma } = await import('../config/prisma');
  const store = await prisma.store.findFirst();
  
  if (!store?.id) {
    throw new ApiError(404, 'Store tidak ditemukan.');
  }
  
  return store.id;
};

export const getOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const data = await orderService.getOrders(storeId, req.query);
    sendSuccess(res, 200, 'Pesanan berhasil diambil', data);
  } catch (error) { next(error); }
};

export const getOrderDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const order = await orderService.getOrderDetail(req.params.id, storeId);
    sendSuccess(res, 200, 'Detail pesanan', order);
  } catch (error) { next(error); }
};

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const data = updateOrderStatusSchema.parse(req.body);
    const order = await orderService.updateOrderStatus(req.params.id, storeId, req.user!.id, data);
    sendSuccess(res, 200, `Status diperbarui menjadi ${order.status}`, order);
  } catch (error) { next(error); }
};

export const updatePayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const data = updatePaymentStatusSchema.parse(req.body);
    const order = await orderService.updatePaymentStatus(req.params.id, storeId, data);
    sendSuccess(res, 200, 'Status pembayaran diperbarui', order);
  } catch (error) { next(error); }
};

export const assignCourier = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const { courierId } = req.body;
    if (!courierId) throw new ApiError(400, 'courierId wajib diisi');
    const order = await orderService.assignCourier(req.params.id, storeId, courierId);
    sendSuccess(res, 200, 'Kurir berhasil ditugaskan', order);
  } catch (error) { next(error); }
};