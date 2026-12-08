// src/controllers/owner-dashboard.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as dashboardService from '../services/owner-dashboard.service';
import { dashboardQuerySchema } from '../validations/owner.validation';
import { sendSuccess } from '../utils/api-response';
import { ApiError } from '../utils/api-error';

// Helper: Ambil store_id owner
const getOwnerStoreId = async (userId: string): Promise<string> => {
  const { prisma } = await import('../config/prisma');
  
  // Cari store yang punya order dari user ini (fallback)
  const store = await prisma.store.findFirst({
    where: { orders: { some: { client_id: userId } } },
  });
  
  // Jika tidak ada, ambil store pertama yang tersedia
  const fallbackStore = await prisma.store.findFirst();
  
  const storeId = store?.id || fallbackStore?.id;
  
  if (!storeId) {
    throw new ApiError(404, 'Store tidak ditemukan. Hubungi administrator.');
  }
  
  return storeId; // Sekarang return type pasti string
};

export const getDashboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getOwnerStoreId(req.user!.id);
    const stats = await dashboardService.getDashboardStats(storeId);
    sendSuccess(res, 200, 'Dashboard berhasil diambil', stats);
  } catch (error) { 
    next(error); 
  }
};

export const getRevenueChart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { period } = dashboardQuerySchema.parse(req.query);
    const storeId = await getOwnerStoreId(req.user!.id);
    const chart = await dashboardService.getRevenueChart(storeId, period);
    sendSuccess(res, 200, 'Grafik pendapatan', chart);
  } catch (error) { 
    next(error); 
  }
};

export const getRecentOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getOwnerStoreId(req.user!.id);
    const orders = await dashboardService.getRecentOrders(storeId, 5);
    sendSuccess(res, 200, 'Pesanan terbaru', orders);
  } catch (error) { 
    next(error); 
  }
};