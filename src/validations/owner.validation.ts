// src/validations/owner.validation.ts
import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(2, 'Nama produk minimal 2 karakter'),
  description: z.string().optional(),
  base_price: z.number().int().min(0, 'Harga tidak boleh negatif'),
  category_slug: z.string().min(1, 'Kategori wajib dipilih'),
  sku: z.string().min(1, 'SKU wajib diisi'),
  stock: z.number().int().min(0).optional().default(0),
  variants: z.array(z.object({
    name: z.string(),
    price_delta: z.number().int().default(0),
    stock: z.number().int().nullable().optional(),
  })).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING_OWNER', 'ARRANGING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED']),
  cancel_reason: z.string().optional(),
});

export const updatePaymentStatusSchema = z.object({
  payment_status: z.enum(['unpaid', 'paid', 'refunded']),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['OWNER', 'KURIR', 'CLIENT']),
});

export const updateUserStatusSchema = z.object({
  is_active: z.boolean(),
});

export const updateOwnerProfileSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().min(8).optional(),
  email: z.string().email().optional(),
  avatar_url: z.string().url().optional(),
});

export const dashboardQuerySchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly', 'yearly']).default('monthly'),
});