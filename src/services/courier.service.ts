// src/services/courier.service.ts
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';
import { uploadToCloudinary } from './cloudinary.service';

// Catatan: Jika applyCourierBonus belum ada di order.service, hapus baris import ini
// import { applyCourierBonus } from './order.service'; 

export const updateCourierStatus = async (userId: string, isOnline: boolean) => {
  await prisma.courierProfile.upsert({
    where: { user_id: userId },
    create: { user_id: userId, is_on_shift: isOnline },
    update: { is_on_shift: isOnline },
  });
  return { is_online: isOnline };
};

export const updateCourierProfile = async (userId: string, data: any) => {
  return await prisma.courierProfile.upsert({
    where: { user_id: userId },
    create: { user_id: userId, ...data },
    update: data,
  });
};

export const acceptOffer = async (orderId: string, courierId: string) => {
  const order = await prisma.order.findUnique({ 
    where: { id: orderId },
    include: { client: true, store: true, items: true } 
  });

  if (!order || order.status !== 'PENDING_OWNER') {
    throw new ApiError(404, 'Operan tidak tersedia atau sudah diproses');
  }
  
  if (order.courier_id && order.courier_id !== courierId) {
    throw new ApiError(409, 'Operan sudah diambil kurir lain');
  }

  return await prisma.order.update({
    where: { id: orderId },
    data: { 
      courier_id: courierId, 
      status: 'ARRANGING', 
      events: { create: { actor_id: courierId, event: 'COURIER_ACCEPTED_OFFER' } }
    },
    include: { client: true, store: true, items: true }
  });
};

export const declineOffer = async (orderId: string, courierId: string) => {
  await prisma.orderEvent.create({
    data: { order_id: orderId, actor_id: courierId, event: 'COURIER_DECLINED_OFFER' }
  }).catch(() => {});
  return { message: 'Operan ditolak' };
};

/**
 * PERBAIKAN UTAMA: Menambahkan include items dan store
 */
export const verifyHandoverCode = async (orderId: string, code: string) => {
  const order = await prisma.order.findUnique({ 
    where: { id: orderId },
    include: { 
      items: true,  // Wajib agar order.items valid
      store: true   // Wajib agar order.store valid
    } 
  });
  
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');
  
  const expectedCode = order.handover_code || `FL-${order.order_no.slice(-4)}`;
  
  if (code.toUpperCase() !== expectedCode.toUpperCase()) {
    throw new ApiError(400, 'Kode serah terima tidak valid');
  }
  
  return { 
    valid: true, 
    product_name: order.items[0]?.product_name || 'Produk Tidak Diketahui',
    store_name: order.store?.name || 'Florist'
  };
};

export const submitPod = async (orderId: string, courierId: string, data: any, file?: Express.Multer.File) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.courier_id !== courierId) throw new ApiError(403, 'Bukan pesanan Anda');
  if (order.status !== 'OUT_FOR_DELIVERY') throw new ApiError(400, 'Pesanan belum dalam tahap antar');

  let pod_photo_path: string | undefined;
  if (file) {
    const up = await uploadToCloudinary(file.buffer);
    pod_photo_path = up.secure_url;
  }

  return await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: 'COMPLETED',
        delivered_at: new Date(),
        receiver_name: data.receiver_name,
        pod_note: data.pod_note,
        pod_photo_path,
        events: { create: { actor_id: courierId, event: 'DELIVERED_WITH_POD' } }
      },
      include: { items: true }
    });

    // Opsional: Panggil logic bonus jika ada
    // try { await applyCourierBonus(orderId); } catch (e) { console.error(e); }
    
    return updated;
  });
};

export const reportIssue = async (orderId: string, courierId: string, data: any) => {
  return await prisma.issue.create({
    data: { order_id: orderId, reported_by: courierId, type: data.type, note: data.note }
  });
};

export const getCourierStats = async (userId: string) => {
  const now = new Date();
  const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
  startOfWeek.setHours(0,0,0,0);

  const [completed, earnings, issues, profile] = await Promise.all([
    prisma.order.count({ 
      where: { courier_id: userId, status: 'COMPLETED', delivered_at: { gte: startOfWeek } } 
    }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { courier_id: userId, status: 'COMPLETED', delivered_at: { gte: startOfWeek } }
    }),
    prisma.issue.count({ where: { reported_by: userId, resolved_at: null } }),
    prisma.courierProfile.findUnique({ where: { user_id: userId } })
  ]);

  return {
    completed_this_week: completed,
    total_earning: earnings._sum.total || 0,
    active_issues: issues,
    rating: profile?.rating_avg || 0,
    on_time_pct: profile?.on_time_pct || 100,
    vehicle: profile?.vehicle,
    plate_number: profile?.plate_number
  };
};