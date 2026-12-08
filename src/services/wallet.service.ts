// src/services/wallet.service.ts
import { prisma } from '../config/prisma';
import { MIN_TOPUP } from '../utils/constants';
import { ApiError } from '../utils/api-error';

export const getWallet = async (userId: string) => {
  const wallet = await prisma.wallet.upsert({
    where: { user_id: userId },
    create: { user_id: userId, balance: 0 },
    update: {},
    include: { 
      transactions: { orderBy: { created_at: 'desc' }, take: 20 } 
    },
  });
  return wallet;
};

export const topup = async (userId: string, amount: number) => {
  if (amount < MIN_TOPUP) throw new ApiError(400, `Minimum pengisian Rp${MIN_TOPUP}`);
  
  return await prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { user_id: userId },
      create: { user_id: userId, balance: amount },
      update: { balance: { increment: amount } },
    });
    await tx.walletTransaction.create({
      data: {
        wallet_id: wallet.id, direction: 'in', kind: 'topup',
        amount, balance_after: wallet.balance, description: 'Isi saldo Florist Pay',
      },
    });
    return wallet;
  });
};

export const withdraw = async (userId: string, amount: number) => {
  const wallet = await prisma.wallet.findUnique({ where: { user_id: userId } });
  if (!wallet || wallet.balance < amount) {
    throw new ApiError(400, 'Saldo tidak mencukupi untuk penarikan');
  }
  
  return await prisma.$transaction(async (tx) => {
    const updated = await tx.wallet.update({
      where: { user_id: userId },
      data: { balance: { decrement: amount } }
    });
    await tx.walletTransaction.create({
      data: {
        wallet_id: updated.id,
        direction: 'out',
        kind: 'payout',
        amount,
        balance_after: updated.balance,
        description: 'Penarikan saldo kurir'
      }
    });
    return updated;
  });
};