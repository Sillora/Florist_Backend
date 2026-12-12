// src/controllers/owner-product.controller.ts
import { Request, Response, NextFunction } from 'express';
import * as productService from '../services/owner-product.service';
import { createProductSchema, updateProductSchema } from '../validations/owner.validation';
import { sendSuccess } from '../utils/api-response';
import { ApiError } from '../utils/api-error';

const getStoreId = async (): Promise<string> => {
  const { prisma } = await import('../config/prisma');
  const store = await prisma.store.findFirst();
  if (!store?.id) throw new ApiError(404, 'Store tidak ditemukan. Hubungi administrator.');
  return store.id;
};

// ✅ SOLUSI A: multipart/form-data mengirim semua nilai sebagai STRING.
// Normalisasi ke tipe yang diharapkan Zod sebelum validasi.
function normalizeBody(body: any) {
  const b: any = { ...body };

  // ============================================================
  // 1. String angka → number
  // ============================================================
  for (const key of ['basePrice', 'base_price', 'price', 'stock']) {
    if (b[key] !== undefined && b[key] !== '') {
      const n = Number(b[key]);
      if (!Number.isNaN(n)) b[key] = n;
    } else if (b[key] === '') {
      delete b[key];
    }
  }

  // ============================================================
  // 2. String boolean → boolean
  // ============================================================
  for (const key of ['isActive', 'is_active']) {
    if (b[key] !== undefined) b[key] = b[key] === true || b[key] === 'true';
  }

  // ============================================================
  // 3. variants: string JSON → array
  // ============================================================
  if (typeof b.variants === 'string') {
    try { b.variants = JSON.parse(b.variants); } catch { delete b.variants; }
  }

  // ============================================================
  // 4. Samakan alias ke snake_case (service pakai snake_case)
  // ============================================================

  // 🔧 FIX UTAMA: price → base_price
  // Flutter form hanya mengirim `price`, sedangkan schema Zod
  // membutuhkan `base_price` atau `basePrice`. Tanpa alias ini,
  // refine 'Harga wajib diisi' selalu gagal → 400 Bad Request.
  if (
    b.price !== undefined &&
    b.base_price === undefined &&
    b.basePrice === undefined
  ) {
    b.base_price = b.price;
  }

  // camelCase → snake_case
  if (b.basePrice !== undefined && b.base_price === undefined) {
    b.base_price = b.basePrice;
  }

  // Kategori: terima beberapa variasi nama field
  if (b.catSlug !== undefined && b.category_slug === undefined) {
    b.category_slug = b.catSlug;
  }
  if (b.cat_slug !== undefined && b.category_slug === undefined) {
    b.category_slug = b.cat_slug;
  }
  if (b.categorySlug !== undefined && b.category_slug === undefined) {
    b.category_slug = b.categorySlug;
  }

  // Store
  if (b.storeId !== undefined && b.store_id === undefined) {
    b.store_id = b.storeId;
  }

  // ============================================================
  // 5. Default varian bila tidak dikirim
  //    (form Flutter hanya kirim stock, bukan variants)
  // ============================================================
  if (!b.variants && b.stock !== undefined) {
    b.variants = [{ name: 'Standar', priceDelta: 0, stock: b.stock }];
  }

  return b;
}

export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId();
    const data = await productService.getProducts(storeId, req.query);
    sendSuccess(res, 200, 'Produk berhasil diambil', data);
  } catch (error) { next(error); }
};

export const getProductDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId();
    const product = await productService.getProductDetail(req.params.id, storeId);
    sendSuccess(res, 200, 'Detail produk', product);
  } catch (error) { next(error); }
};

export const createProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId();
    const normalized = normalizeBody(req.body);
    if (!normalized.sku) normalized.sku = `SKU-${Date.now()}`;

    const parsed = createProductSchema.safeParse(normalized);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.issues.map(i => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
    }

    const product = await productService.createProduct(storeId, parsed.data, req.file);
    sendSuccess(res, 201, 'Produk berhasil dibuat', product);
  } catch (error) { next(error); }
};

export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId();
    const normalized = normalizeBody(req.body);

    const parsed = updateProductSchema.safeParse(normalized);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validasi gagal',
        errors: parsed.error.issues.map(i => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
    }

    const product = await productService.updateProduct(req.params.id, storeId, parsed.data, req.file);
    sendSuccess(res, 200, 'Produk berhasil diperbarui', product);
  } catch (error) { next(error); }
};

export const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId();
    const result = await productService.deleteProduct(req.params.id, storeId);
    sendSuccess(res, 200, result.message);
  } catch (error) { next(error); }
};

export const getLowStock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const storeId = await getStoreId();
    const products = await productService.getLowStockProducts(storeId);
    sendSuccess(res, 200, 'Produk stok menipis', products);
  } catch (error) { next(error); }
};