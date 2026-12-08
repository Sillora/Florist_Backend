// src/controllers/order.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as orderService from '../services/order.service';
import {
  checkoutSchema, updateStatusSchema, assignCourierSchema, ratingSchema,
} from '../validations/commerce.validation';
import { sendSuccess } from '../utils/api-response';

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = checkoutSchema.parse(req.body);
    const order = await orderService.createOrder(req.user!.id, data);
    sendSuccess(res, 201, `Pesanan ${order.order_no} berhasil dibuat`, order);
  } catch (error) { next(error); }
};

export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await orderService.getMyOrders(req.user!.id, req.user!.role, req.query);
    sendSuccess(res, 200, 'Pesanan berhasil diambil', orders);
  } catch (error) { next(error); }
};

export const getOrderDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.getOrderDetail(req.params.id, req.user!.id, req.user!.role);
    sendSuccess(res, 200, 'Detail pesanan berhasil diambil', order);
  } catch (error) { next(error); }
};

export const cancelOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.cancelOrder(req.params.id, req.user!.id, req.user!.role, req.body.reason);
    sendSuccess(res, 200, 'Pesanan dibatalkan', order);
  } catch (error) { next(error); }
};

export const updateOrderStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = updateStatusSchema.parse(req.body);
    const order = await orderService.updateOrderStatus(req.params.id, req.user!.id, req.user!.role, data);
    sendSuccess(res, 200, `Status diperbarui menjadi ${order.status}`, order);
  } catch (error) { next(error); }
};

export const assignCourier = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { courierId } = assignCourierSchema.parse(req.body);
    const order = await orderService.assignCourier(req.params.id, courierId);
    sendSuccess(res, 200, 'Kurir berhasil ditugaskan', order);
  } catch (error) { next(error); }
};

export const rateOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = ratingSchema.parse(req.body);
    const result = await orderService.rateOrder(req.params.id, req.user!.id, data);
    sendSuccess(res, 201, result.message);
  } catch (error) { next(error); }
};