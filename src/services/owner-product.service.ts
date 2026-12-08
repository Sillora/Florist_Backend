// src/services/owner-product.service.ts
import { prisma } from '../config/prisma';
import { uploadToCloudinary } from './cloudinary.service';
import { ApiError } from '../utils/api-error';

export const getProducts = async (storeId: string, query: any) => {
  const { category, q, sort = 'newest', page = 1, limit = 20 } = query;

  const where: any = {
    store_id: storeId,
    ...(category && category !== 'all' ? { category: { slug: category } } : {}),
    ...(q ? {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ],
    } : {}),
  };

  const orderBy: any = 
    sort === 'price_low' ? { base_price: 'asc' } :
    sort === 'price_high' ? { base_price: 'desc' } :
    sort === 'name' ? { name: 'asc' } :
    { created_at: 'desc' };

  const [total, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: {
          orderBy: { sort_order: 'asc' },
          select: { id: true, name: true, price_delta: true, stock: true },
        },
      },
    }),
  ]);

  return { total, page: Number(page), limit: Number(limit), products };
};

export const getProductDetail = async (productId: string, storeId: string) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, store_id: storeId },
    include: {
      category: true,
      variants: { orderBy: { sort_order: 'asc' } },
    },
  });
  if (!product) throw new ApiError(404, 'Produk tidak ditemukan');
  return product;
};

export const createProduct = async (storeId: string, data: any, file?: Express.Multer.File) => {
  const category = await prisma.category.findFirst({
    where: { store_id: storeId, slug: data.category_slug },
  });
  if (!category) throw new ApiError(404, 'Kategori tidak ditemukan di toko ini');

  let image_url: string | undefined;
  if (file) {
    const up = await uploadToCloudinary(file.buffer);
    image_url = up.secure_url;
  }

  return await prisma.product.create({
    data: {
      store_id: storeId,
      category_id: category.id,
      sku: data.sku,
      name: data.name,
      description: data.description,
      base_price: data.base_price,
      image_url,
      variants: data.variants ? {
        create: data.variants.map((v: any, i: number) => ({
          name: v.name,
          price_delta: v.priceDelta || 0,
          stock: v.stock ?? null,
          sort_order: i,
        })),
      } : undefined,
    },
    include: { variants: true, category: true },
  });
};

export const updateProduct = async (productId: string, storeId: string, data: any, file?: Express.Multer.File) => {
  const existing = await prisma.product.findFirst({
    where: { id: productId, store_id: storeId },
  });
  if (!existing) throw new ApiError(404, 'Produk tidak ditemukan');

  let image_url = existing.image_url;
  if (file) {
    const up = await uploadToCloudinary(file.buffer);
    image_url = up.secure_url;
  }

  const updateData: any = {
    ...(data.name ? { name: data.name } : {}),
    ...(data.description !== undefined ? { description: data.description } : {}),
    ...(data.base_price !== undefined ? { base_price: data.base_price } : {}),
    image_url,
  };

  if (data.category_slug && data.category_slug !== existing.category_id) {
    const category = await prisma.category.findFirst({
      where: { store_id: storeId, slug: data.category_slug },
    });
    if (category) updateData.category_id = category.id;
  }

  return await prisma.product.update({
    where: { id: productId },
    data: updateData,
    include: { variants: true, category: true },
  });
};

export const deleteProduct = async (productId: string, storeId: string) => {
  const existing = await prisma.product.findFirst({
    where: { id: productId, store_id: storeId },
  });
  if (!existing) throw new ApiError(404, 'Produk tidak ditemukan');
  
  await prisma.product.delete({ where: { id: productId } });
  return { message: 'Produk berhasil dihapus' };
};

export const getLowStockProducts = async (storeId: string, threshold = 5) => {
  return await prisma.product.findMany({
    where: {
      store_id: storeId,
      is_active: true,
      variants: {
        some: { stock: { lte: threshold } },
      },
    },
    include: {
      variants: {
        where: { stock: { lte: threshold } },
        select: { id: true, name: true, stock: true },
      },
    },
  });
};