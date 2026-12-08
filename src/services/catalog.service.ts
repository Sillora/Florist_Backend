// src/services/catalog.service.ts
import { prisma } from '../config/prisma';
import { productCardSelect } from './product.helper';

export const getCategories = async (storeId?: string) => {
  return await prisma.category.findMany({
    where: storeId ? { store_id: storeId } : undefined,
    orderBy: { sort_order: 'asc' },
    include: { _count: { select: { products: true } } },
  });
};

export const getProducts = async (query: any) => {
  const { storeId, category, q, sort = 'pop', page = 1, limit = 20 } = query;

  const where: any = {
    is_active: true,
    ...(storeId ? { store_id: storeId } : {}),
    ...(category && category !== 'all' ? { category: { slug: category } } : {}),
    ...(q ? {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ],
    } : {}),
  };

  const orderBy: any =
    sort === 'low'  ? { base_price: 'asc' }  :
    sort === 'high' ? { base_price: 'desc' } :
    sort === 'rate' ? { rating_avg: 'desc' } :
                      { sold_count: 'desc' };

  const [total, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      select: productCardSelect,
    }),
  ]);

  return { total, page: Number(page), limit: Number(limit), products };
};

export const getProductDetail = async (productId: string) => {
  return await prisma.product.findUnique({
    where: { id: productId },
    select: {
      ...productCardSelect,
      description: true,
      store: { select: { id: true, name: true, slug: true, is_open: true } },
    },
  });
};