// src/services/owner-user.service.ts
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';

export const getUsers = async (query: any) => {
  const { role, q, page = 1, limit = 20 } = query;

  const where: any = {
    ...(role && role !== 'all' ? { role } : {}),
    ...(q ? {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ],
    } : {}),
  };

  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      select: {
        id: true, name: true, email: true, phone: true,
        role: true, is_active: true, created_at: true,
        clientProfile: { select: { points: true } },
        courierProfile: { select: { rating_avg: true, on_time_pct: true } },
      },
    }),
  ]);

  return { total, page: Number(page), limit: Number(limit), users };
};

export const updateUserRole = async (userId: string, data: any) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new ApiError(404, 'User tidak ditemukan');

  return await prisma.user.update({
    where: { id: userId },
    data: { role: data.role },
    select: { id: true, name: true, role: true },
  });
};

export const updateUserStatus = async (userId: string, data: any) => {
  return await prisma.user.update({
    where: { id: userId },
    data: { is_active: data.is_active },
    select: { id: true, name: true, is_active: true },
  });
};

export const getUserStats = async () => {
  const [total, byRole] = await Promise.all([
    prisma.user.count(),
    prisma.user.groupBy({
      by: ['role'],
      _count: { _all: true },
    }),
  ]);

  const roleMap: Record<string, number> = {};
  byRole.forEach(r => { roleMap[r.role] = r._count._all; });

  return { total, by_role: roleMap };
};