import { z } from 'zod';

const variantSchema = z.object({
  name: z.string(),
  price_delta: z.coerce.number().int().optional(),
  priceDelta: z.coerce.number().int().optional(),
  stock: z.coerce.number().int().nullable().optional(),
});

export const createProductSchema = z.object({
  store_id: z.string().optional(),
  storeId: z.string().optional(),
  name: z.string().min(2, 'Nama produk minimal 2 karakter'),
  description: z.string().optional(),
  base_price: z.coerce.number().int().min(0).optional(),
  basePrice: z.coerce.number().int().min(0).optional(),
  category_slug: z.string().optional(),
  categorySlug: z.string().optional(),
  sku: z.string().min(1),
  stock: z.coerce.number().int().min(0).optional(),
  variants: z.array(variantSchema).optional(),
})
.refine(d => (d.base_price ?? d.basePrice) !== undefined, { message: 'Harga wajib diisi' })
.refine(d => (d.category_slug ?? d.categorySlug) !== undefined, { message: 'Kategori wajib dipilih' });

export const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  base_price: z.coerce.number().int().min(0).optional(),
  basePrice: z.coerce.number().int().min(0).optional(),
  category_slug: z.string().optional(),
  categorySlug: z.string().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  variants: z.array(variantSchema).optional(),
});

// ... schema lain (order, user, dll) biarkan tetap seperti sebelumnya