// src/services/product.helper.ts
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';

/**
 * FUNCTION: Ambil gambar produk (dipakai di card catalog)
 * Return URL Cloudinary atau null (frontend fallback ke ikon)
 */
export const getProductImage = async (productId: string): Promise<string | null> => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { image_url: true },
  });
  if (!product) throw new ApiError(404, 'Produk tidak ditemukan');
  return product.image_url;
};

/**
 * FUNCTION: Ambil nama produk
 */
export const getProductName = async (productId: string): Promise<string> => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { name: true },
  });
  if (!product) throw new ApiError(404, 'Produk tidak ditemukan');
  return product.name;
};

/**
 * FUNCTION: Ambil nama user (untuk notifikasi / ringkasan pesanan)
 */
export const getUserName = async (userId: string): Promise<string> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });
  if (!user) throw new ApiError(404, 'User tidak ditemukan');
  return user.name;
};

/**
 * Select shape standar untuk KARTU KATALOG (grid2 di UI)
 */
export const productCardSelect = {
  id: true,
  name: true,
  icon: true,
  image_url: true,
  base_price: true,
  rating_avg: true,
  rating_count: true,
  sold_count: true,
  category: { select: { slug: true, name: true } },
  variants: {
    where: { is_active: true },
    orderBy: { sort_order: 'asc' as const },
    select: { id: true, name: true, price_delta: true, stock: true },
  },
};