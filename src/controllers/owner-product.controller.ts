// src/controllers/owner-product.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as productService from '../services/owner-product.service';
import { createProductSchema, updateProductSchema } from '../validations/owner.validation';
import { sendSuccess } from '../utils/api-response';
import { ApiError } from '../utils/api-error';

// Helper: Ambil store_id owner dengan validasi
const getStoreId = async (userId: string): Promise<string> => {
  const { prisma } = await import('../config/prisma');
  const store = await prisma.store.findFirst();
  
  if (!store?.id) {
    throw new ApiError(404, 'Store tidak ditemukan. Silakan buat toko terlebih dahulu.');
  }
  
  return store.id; // Return type pasti string
};

export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const data = await productService.getProducts(storeId, req.query);
    sendSuccess(res, 200, 'Produk berhasil diambil', data);
  } catch (error) { 
    next(error); 
  }
};

export const getProductDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const product = await productService.getProductDetail(req.params.id, storeId);
    sendSuccess(res, 200, 'Detail produk', product);
  } catch (error) { 
    next(error); 
  }
};

export const createProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const data = createProductSchema.parse(req.body);
    const product = await productService.createProduct(storeId, data, req.file);
    sendSuccess(res, 201, 'Produk berhasil dibuat', product);
  } catch (error) { 
    next(error); 
  }
};

export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const data = updateProductSchema.parse(req.body);
    const product = await productService.updateProduct(req.params.id, storeId, data, req.file);
    sendSuccess(res, 200, 'Produk berhasil diperbarui', product);
  } catch (error) { 
    next(error); 
  }
};

export const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const result = await productService.deleteProduct(req.params.id, storeId);
    sendSuccess(res, 200, result.message);
  } catch (error) { 
    next(error); 
  }
};

export const getLowStock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId(req.user!.id);
    const products = await productService.getLowStockProducts(storeId);
    sendSuccess(res, 200, 'Produk stok menipis', products);
  } catch (error) { 
    next(error); 
  }
};