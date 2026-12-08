// src/controllers/cart.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as cartService from '../services/cart.service';
import { addCartItemSchema, updateQtySchema } from '../validations/commerce.validation';
import { sendSuccess } from '../utils/api-response';

export const getCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    sendSuccess(res, 200, 'Keranjang berhasil diambil', await cartService.getCart(req.user!.id));
  } catch (error) { next(error); }
};

export const addToCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = addCartItemSchema.parse(req.body);
    sendSuccess(res, 201, 'Ditambahkan ke keranjang', await cartService.addToCart(req.user!.id, data));
  } catch (error) { next(error); }
};

export const updateItemQty = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { qty } = updateQtySchema.parse(req.body);
    sendSuccess(res, 200, 'Jumlah diperbarui', await cartService.updateItemQty(req.user!.id, req.params.id, qty));
  } catch (error) { next(error); }
};

export const removeItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    sendSuccess(res, 200, 'Item dihapus', await cartService.removeItem(req.user!.id, req.params.id));
  } catch (error) { next(error); }
};

export const clearCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    sendSuccess(res, 200, 'Keranjang dikosongkan', await cartService.clearCart(req.user!.id));
  } catch (error) { next(error); }
};