// src/services/owner-order.service.ts
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';

export const getOrders = async (storeId: string, query: any) => {
  const { status, payment_status, q, sort = 'newest', page = 1, limit = 20 } = query;

  const where: any = {
    store_id: storeId,
    ...(status && status !== 'all' ? { status } : {}),
    ...(payment_status ? { payment_status } : {}),
    ...(q ? {
      OR: [
        { order_no: { contains: q, mode: 'insensitive' } },
        { recipient_name: { contains: q, mode: 'insensitive' } },
        { client: { name: { contains: q, mode: 'insensitive' } } },
        { items: { some: { product_name: { contains: q, mode: 'insensitive' } } } },
      ],
    } : {}),
  };

  const orderBy: any = 
    sort === 'oldest' ? { created_at: 'asc' } :
    sort === 'total_high' ? { total: 'desc' } :
    sort === 'total_low' ? { total: 'asc' } :
    { created_at: 'desc' };

  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      include: {
        client: { select: { id: true, name: true, phone: true } },
        courier: { select: { id: true, name: true, phone: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, image_url: true } },
            // ✅ HAPUS variant: true karena tidak ada relasi di schema
          },
        },
      },
    }),
  ]);

  return { total, page: Number(page), limit: Number(limit), orders };
};

export const getOrderDetail = async (orderId: string, storeId: string) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, store_id: storeId },
    include: {
      client: true,
      courier: {
        include: { courierProfile: true },
      },
      items: {
        include: { 
          product: true,
          // ✅ JANGAN gunakan variant: true
        },
      },
      events: { orderBy: { created_at: 'asc' } },
      rating: true,
      issue: true,
    },
  });
  
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');

  // ✅ OPSIONAL: Ambil data varian secara manual jika diperlukan
  // const itemsWithVariants = await Promise.all(
  //   order.items.map(async (item) => {
  //     let variantData = null;
  //     if (item.variant_id) { // Pastikan field variant_id ada di OrderItem
  //       variantData = await prisma.productVariant.findUnique({
  //         where: { id: item.variant_id }
  //       });
  //     }
  //     return { ...item, variant: variantData };
  //   })
  // );
  // order.items = itemsWithVariants as any;

  return order;
};

export const updateOrderStatus = async (orderId: string, storeId: string, userId: string, data: any) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, store_id: storeId },
  });
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');

  const now = new Date();
  const patch: any = {
    status: data.status,
    events: { create: { actor_id: userId, event: `OWNER_SET_${data.status}` } },
  };

  if (data.status === 'ARRANGING') patch.confirmed_at = now;
  if (data.status === 'READY_FOR_PICKUP') patch.arranged_at = now;
  if (data.status === 'CANCELLED') {
    patch.cancelled_at = now;
    patch.cancel_reason = data.cancel_reason || 'Dibatalkan owner';
  }

  return await prisma.order.update({
    where: { id: orderId },
    data: patch,
    include: { client: true, items: true },
  });
};

export const updatePaymentStatus = async (orderId: string, storeId: string, data: any) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, store_id: storeId },
  });
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');

  const patch: any = { payment_status: data.payment_status };
  if (data.payment_status === 'paid') patch.paid_at = new Date();

  return await prisma.order.update({
    where: { id: orderId },
    data: patch,
  });
};

export const assignCourier = async (orderId: string, storeId: string, courierId: string) => {
  const courier = await prisma.user.findFirst({
    where: { id: courierId, role: 'KURIR' },
  });
  if (!courier) throw new ApiError(404, 'Kurir tidak ditemukan');

  return await prisma.order.update({
    where: { id: orderId },
    data: { courier_id: courierId },
    include: { courier: { select: { id: true, name: true, phone: true } } },
  });
};