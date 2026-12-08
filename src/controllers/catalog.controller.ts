// src/controllers/catalog.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as catalogService from '../services/catalog.service';
import { sendSuccess } from '../utils/api-response';

export const getCategories = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await catalogService.getCategories(req.query.storeId as string | undefined);
    sendSuccess(res, 200, 'Kategori berhasil diambil', data);
  } catch (error) { next(error); }
};

export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await catalogService.getProducts(req.query);
    sendSuccess(res, 200, 'Produk berhasil diambil', data);
  } catch (error) { next(error); }
};

export const getProductDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await catalogService.getProductDetail(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: 'Produk tidak ditemukan' });
    sendSuccess(res, 200, 'Detail produk berhasil diambil', data);
  } catch (error) { next(error); }
};