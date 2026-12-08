// src/services/order.service.ts
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';
import { shipFor, POINTS_PER_RP } from '../utils/constants';

/* ---------- Helper: pastikan profil client ada ---------- */
const ensureClientProfile = async (tx: any, userId: string) => {
  return tx.clientProfile.upsert({
    where: { user_id: userId },
    create: { user_id: userId },
    update: {},
  });
};

/* ---------- Dynamic Bonus Engine (pengganti trigger DDL) ---------- */
export const applyCourierBonus = async (orderId: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { store: true, rating: true },
  });
  if (!order || order.status !== 'COMPLETED' || !order.courier_id) return null;
  if (order.courier_bonus > 0) return null; // bonus sudah diberikan
  if (!order.delivered_at || !order.picked_at) return null;

  const durationMin = (order.delivered_at.getTime() - order.picked_at.getTime()) / 60000;
  const eligible = order.rating?.stars === 5 && durationMin < order.store.bonus_threshold_minutes;
  if (!eligible) return null;

  const bonus = order.store.bonus_amount;
  return await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        courier_bonus: bonus,
        total: order.subtotal + order.shipping_fee + bonus,
      },
    });
    const wallet = await tx.wallet.upsert({
      where: { user_id: order.courier_id! },
      create: { user_id: order.courier_id!, balance: bonus },
      update: { balance: { increment: bonus } },
    });
    await tx.walletTransaction.create({
      data: {
        wallet_id: wallet.id,
        order_id: orderId,
        direction: 'in',
        kind: 'earning',
        amount: bonus,
        balance_after: wallet.balance,
        description: `Bonus pengiriman cepat (< ${order.store.bonus_threshold_minutes} menit) & rating 5`,
      },
    });
    return updated;
  });
};

/* ---------- CHECKOUT ---------- */
export const createOrder = async (userId: string, data: any) => {
  const cart = await prisma.cart.findFirst({
    where: { user_id: userId },
    include: {
      items: { include: { product: true, variant: true } },
    },
  });
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Keranjang masih kosong');

  const items = cart.items.map((it) => {
    const unit = it.product.base_price + it.variant.price_delta;
    return {
      product_id: it.product_id,
      product_name: it.product.name,
      variant_name: it.variant.name,
      unit_price: unit,
      qty: it.qty,
      line_total: unit * it.qty,
    };
  });

  const subtotal = items.reduce((s, i) => s + i.line_total, 0);
  const shipping = shipFor(subtotal);
  const total = subtotal + shipping;
  const orderNo = `FLR-${(await prisma.order.count()) + 241301}`;

  return await prisma.$transaction(async (tx) => {
    // 1. Pembayaran WALLET: potong saldo
    if (data.paymentMethod === 'WALLET') {
      const wallet = await tx.wallet.findUnique({ where: { user_id: userId } });
      if (!wallet || wallet.balance < total) {
        throw new ApiError(400, 'Saldo Florist Pay tidak cukup');
      }
      const newBalance = wallet.balance - total;
      await tx.wallet.update({ where: { user_id: userId }, data: { balance: newBalance } });
      // Transaksi dibuat setelah order ada (butuh order_id)
    }

    const paid = data.paymentMethod !== 'COD';

    // 2. Buat Order + Items
    const order = await tx.order.create({
      data: {
        store_id: cart.store_id,
        order_no: orderNo,
        client_id: userId,
        status: 'PENDING_OWNER',
        recipient_name: data.recipientName,
        recipient_phone: data.recipientPhone,
        recipient_address: data.recipientAddress,
        address_note: data.addressNote,
        schedule_slot: data.scheduleSlot,
        card_message: data.cardMessage,
        subtotal,
        shipping_fee: shipping,
        total,
        payment_method: data.paymentMethod,
        payment_status: paid ? 'paid' : 'unpaid',
        items: { create: items },
        events: { create: { actor_id: userId, event: 'ORDER_CREATED', payload: { payment: data.paymentMethod } } },
      },
      include: { items: true },
    });

    // 3. Catat transaksi wallet (payment / topup tidak relevan di sini)
    if (data.paymentMethod === 'WALLET') {
      const wallet = await tx.wallet.findUnique({ where: { user_id: userId } });
      await tx.walletTransaction.create({
        data: {
          wallet_id: wallet!.id,
          order_id: order.id,
          direction: 'out',
          kind: 'payment',
          amount: total,
          balance_after: wallet!.balance,
          description: `Pembayaran ${orderNo}`,
        },
      });
    }

    // 4. Kosongkan keranjang
    await tx.cartItem.deleteMany({ where: { cart_id: cart.id } });

    return order;
  });
};

/* ---------- LIST & DETAIL ---------- */
export const getMyOrders = async (userId: string, role: string, query: any) => {
  const { status, q, scope } = query;

  const where: any = {
    ...(status && status !== 'all' ? { status } : {}),
    ...(q ? {
      OR: [
        { order_no: { contains: q, mode: 'insensitive' } },
        { recipient_name: { contains: q, mode: 'insensitive' } },
        { items: { some: { product_name: { contains: q, mode: 'insensitive' } } } },
      ],
    } : {}),
  };

  // Tenant scoping berdasarkan role
  if (role === 'OWNER' && query.storeId) where.store_id = query.storeId;
  else if (role === 'KURIR' && scope === 'courier') where.courier_id = userId;
  else if (role === 'KURIR') where.courier_id = userId;
  else where.client_id = userId; // CLIENT default

  return await prisma.order.findMany({
    where,
    orderBy: { created_at: 'desc' },
    include: {
      items: { select: { product_name: true, qty: true, line_total: true } },
      courier: { select: { id: true, name: true } },
      rating: { select: { stars: true } },
    },
  });
};

export const getOrderDetail = async (orderId: string, userId: string, role: string) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      store: { select: { id: true, name: true, phone: true, address: true } },
      client: { select: { id: true, name: true, phone: true } },
      courier: {
        select: {
          id: true, name: true, phone: true,
          courierProfile: { select: { vehicle: true, plate_number: true } },
        },
      },
      rating: true,
      events: { orderBy: { created_at: 'asc' } },
    },
  });
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');

  // Authorization: hanya client pemilik, kurir ditugaskan, atau owner toko
  const isClient = order.client_id === userId;
  const isCourier = order.courier_id === userId;
  const isOwner = role === 'OWNER';
  if (!isClient && !isCourier && !isOwner) throw new ApiError(403, 'Anda tidak berhak melihat pesanan ini');

  return order;
};

/* ---------- CANCEL (+ REFUND) ---------- */
export const cancelOrder = async (orderId: string, userId: string, role: string, reason?: string) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');
  if (order.client_id !== userId && role !== 'OWNER') throw new ApiError(403, 'Bukan pesanan Anda');
  if (!['PENDING_PAYMENT', 'PENDING_OWNER', 'ARRANGING'].includes(order.status)) {
    throw new ApiError(400, 'Pesanan sudah dioper ke kurir, tidak bisa dibatalkan');
  }

  const refund = order.payment_status === 'paid' && order.payment_method === 'WALLET';

  return await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        cancelled_at: new Date(),
        cancel_reason: reason || 'Dibatalkan pengguna',
        payment_status: refund ? 'refunded' : order.payment_status,
        events: { create: { actor_id: userId, event: 'ORDER_CANCELLED', payload: { reason } } },
      },
    });
    if (refund) {
      const wallet = await tx.wallet.findUnique({ where: { user_id: order.client_id } });
      const newBalance = (wallet?.balance || 0) + order.total;
      await tx.wallet.update({ where: { user_id: order.client_id }, data: { balance: newBalance } });
      await tx.walletTransaction.create({
        data: {
          wallet_id: wallet!.id,
          order_id: orderId,
          direction: 'in',
          kind: 'refund',
          amount: order.total,
          balance_after: newBalance,
          description: `Pengembalian dana ${order.order_no}`,
        },
      });
    }
    return updated;
  });
};

/* ---------- STATUS TRANSITION (OWNER / KURIR) ---------- */
export const updateOrderStatus = async (orderId: string, userId: string, role: string, data: any) => {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');

  const target = data.status;
  const now = new Date();

  const rules: Record<string, { from: string[]; roles: string[]; patch: any }> = {
    ARRANGING:        { from: ['PENDING_PAYMENT', 'PENDING_OWNER'], roles: ['OWNER'], patch: { confirmed_at: now } },
    READY_FOR_PICKUP: { from: ['ARRANGING'], roles: ['OWNER'], patch: { arranged_at: now } },
    OUT_FOR_DELIVERY: { from: ['READY_FOR_PICKUP'], roles: ['OWNER', 'KURIR'], patch: { picked_at: now } },
    COMPLETED:        { from: ['OUT_FOR_DELIVERY'], roles: ['OWNER', 'KURIR'], patch: { delivered_at: now } },
  };

  const rule = rules[target];
  if (!rule) throw new ApiError(400, 'Status tujuan tidak valid');
  if (!rule.from.includes(order.status)) {
    throw new ApiError(400, `Transisi tidak_allowed: ${order.status} → ${target}`);
  }
  if (!rule.roles.includes(role)) throw new ApiError(403, 'Role Anda tidak berhak mengubah status ini');

  // Kurir hanya bisa memproses pesanan yang ditugaskan kepadanya
  if (role === 'KURIR') {
    if (target === 'OUT_FOR_DELIVERY' && !order.courier_id) {
      // Auto-assign kurir yang mengambil
      rule.patch.courier_id = userId;
    }
    if (order.courier_id && order.courier_id !== userId) {
      throw new ApiError(403, 'Pesanan ini ditugaskan ke kurir lain');
    }
  }

  const patch: any = {
    status: target,
    ...rule.patch,
    events: { create: { actor_id: userId, event: `STATUS_${target}` } },
  };

  // Saat COMPLETED: lunasi COD + berikan poin client
  if (target === 'COMPLETED') {
    if (order.payment_method === 'COD') patch.payment_status = 'paid';
    const points = Math.max(1, Math.floor(order.total / POINTS_PER_RP));
    patch.points_awarded = points;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.order.update({ where: { id: orderId }, data: patch });
    if (target === 'COMPLETED') {
      await ensureClientProfile(tx, order.client_id);
      await tx.clientProfile.update({
        where: { user_id: order.client_id },
        data: { points: { increment: patch.points_awarded } },
      });
    }
    return result;
  });

  // Cek bonus kurir (rating 5 + cepat) — aman dipanggil meski rating belum ada
  await applyCourierBonus(orderId);

  return updated;
};

/* ---------- ASSIGN COURIER (OWNER) ---------- */
export const assignCourier = async (orderId: string, courierId: string) => {
  const courier = await prisma.user.findFirst({ where: { id: courierId, role: 'KURIR' } });
  if (!courier) throw new ApiError(404, 'Kurir tidak ditemukan');
  return await prisma.order.update({
    where: { id: orderId },
    data: { courier_id: courierId },
  });
};

/* ---------- RATING ---------- */
export const rateOrder = async (orderId: string, userId: string, data: any) => {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) throw new ApiError(404, 'Pesanan tidak ditemukan');
  if (order.client_id !== userId) throw new ApiError(403, 'Hanya pembeli yang bisa menilai');
  if (order.status !== 'COMPLETED') throw new ApiError(400, 'Pesanan belum selesai');

  const existing = await prisma.orderRating.findUnique({ where: { order_id: orderId } });
  if (existing) throw new ApiError(409, 'Pesanan sudah dinilai');

  await prisma.$transaction(async (tx) => {
    await tx.orderRating.create({
      data: { order_id: orderId, client_id: userId, stars: data.stars, comment: data.comment },
    });
    // Update agregat rating produk (mirip trigger fn_update_product_rating)
    for (const item of order.items) {
      if (!item.product_id) continue;
      const prod = await tx.product.findUnique({ where: { id: item.product_id } });
      if (!prod) continue;
      const newCount = prod.rating_count + 1;
      const newAvg = Math.round((((prod.rating_avg * prod.rating_count) + data.stars) / newCount) * 10) / 10;
      await tx.product.update({
        where: { id: item.product_id },
        data: { rating_count: newCount, rating_avg: newAvg },
      });
    }
  });

  // Rating 5 bisa memicu bonus kurir
  await applyCourierBonus(orderId);

  return { message: 'Penilaian tersimpan' };
};