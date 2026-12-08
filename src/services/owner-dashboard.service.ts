// src/services/owner-dashboard.service.ts
import { prisma } from '../config/prisma';

export const getDashboardStats = async (storeId: string) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [
    revenueThisMonth,
    revenueLastMonth,
    newOrders,
    activeProducts,
    lowStockProducts,
    ordersByStatus
  ] = await Promise.all([
    // Pendapatan bulan ini (hanya yang sudah dibayar & selesai)
    prisma.order.aggregate({
      _sum: { total: true },
      where: {
        store_id: storeId,
        status: 'COMPLETED',
        payment_status: 'paid',
        delivered_at: { gte: startOfMonth },
      },
    }),
    // Pendapatan bulan lalu (untuk hitung persentase)
    prisma.order.aggregate({
      _sum: { total: true },
      where: {
        store_id: storeId,
        status: 'COMPLETED',
        payment_status: 'paid',
        delivered_at: { gte: startOfLastMonth, lt: startOfMonth },
      },
    }),
    // Pesanan baru (belum diproses)
    prisma.order.count({
      where: {
        store_id: storeId,
        status: { in: ['PENDING_PAYMENT', 'PENDING_OWNER'] },
      },
    }),
    // Produk aktif
    prisma.product.count({
      where: { store_id: storeId, is_active: true },
    }),
    // Produk stok menipis (anggap < 5)
    prisma.product.count({
      where: {
        store_id: storeId,
        is_active: true,
        variants: {
          some: {
            stock: { lte: 5 },
          },
        },
      },
    }),
    // Group by status
    prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
      where: { store_id: storeId },
    }),
  ]);

  const revenue = revenueThisMonth._sum.total || 0;
  const lastRevenue = revenueLastMonth._sum.total || 0;
  const revenueGrowth = lastRevenue > 0 
    ? Math.round(((revenue - lastRevenue) / lastRevenue) * 100) 
    : 0;

  const statusMap: Record<string, number> = {};
  ordersByStatus.forEach(o => { statusMap[o.status] = o._count._all; });

  return {
    revenue: {
      total: revenue,
      growth_percentage: revenueGrowth,
      period: 'monthly',
    },
    new_orders: newOrders,
    active_products: activeProducts,
    low_stock_products: lowStockProducts,
    orders_by_status: statusMap,
  };
};

export const getRecentOrders = async (storeId: string, limit = 5) => {
  return await prisma.order.findMany({
    where: { store_id: storeId },
    orderBy: { created_at: 'desc' },
    take: limit,
    include: {
      client: { select: { id: true, name: true, phone: true } },
      items: { 
        take: 1,
        include: { 
          product: { select: { id: true, name: true, image_url: true } } 
        } 
      },
    },
  });
};

export const getRevenueChart = async (storeId: string, period: string) => {
  const now = new Date();
  let startDate: Date;
  let groupBy: 'day' | 'week' | 'month' = 'day';

  if (period === 'daily') {
    startDate = new Date(now.setDate(now.getDate() - 7));
    groupBy = 'day';
  } else if (period === 'weekly') {
    startDate = new Date(now.setDate(now.getDate() - 30));
    groupBy = 'week';
  } else if (period === 'yearly') {
    startDate = new Date(now.setFullYear(now.getFullYear() - 1));
    groupBy = 'month';
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    groupBy = 'day';
  }

  const orders = await prisma.order.findMany({
    where: {
      store_id: storeId,
      status: 'COMPLETED',
      payment_status: 'paid',
      delivered_at: { gte: startDate },
    },
    select: { delivered_at: true, total: true },
  });

  // Grouping sederhana
  const chartData: Record<string, number> = {};
  orders.forEach(o => {
    const date = o.delivered_at!.toISOString().split('T')[0];
    chartData[date] = (chartData[date] || 0) + o.total;
  });

  return Object.entries(chartData).map(([date, total]) => ({ date, total }));
};