// src/validations/commerce.validation.ts
import { z } from 'zod';

export const addCartItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid(),
  qty: z.number().int().min(1).max(20).default(1),
  storeId: z.string().uuid().optional(),
});

export const withdrawSchema = z.object({
  amount: z.number().int().min(20000, 'Minimum penarikan Rp20.000'),
});

export const updateQtySchema = z.object({
  qty: z.number().int().min(1).max(20),
});

export const checkoutSchema = z.object({
  recipientName: z.string().min(2),
  recipientPhone: z.string().min(8),
  recipientAddress: z.string().min(10),
  addressNote: z.string().optional(),
  scheduleSlot: z.coerce.date(),
  cardMessage: z.string().max(200).optional(),
  paymentMethod: z.enum(['WALLET', 'QRIS', 'COD', 'BANK_TRANSFER']),
});

export const updateStatusSchema = z.object({
  status: z.enum(['ARRANGING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'COMPLETED']),
  cancelReason: z.string().optional(),
});

export const assignCourierSchema = z.object({
  courierId: z.string().uuid(),
});

export const ratingSchema = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z.string().max(300).optional(),
});

export const topupSchema = z.object({
  amount: z.number().int().min(10000),
});

export const createProductSchema = z.object({
  storeId: z.string().uuid(),
  categorySlug: z.string(),
  sku: z.string().min(1),
  name: z.string().min(2),
  description: z.string().optional(),
  icon: z.string().optional(),
  basePrice: z.number().int().min(0),
  variants: z.array(z.object({
    name: z.string(),
    priceDelta: z.number().int().default(0),
    stock: z.number().int().nullable().optional(),
  })).optional(),
});

export const updateProductSchema = createProductSchema.partial();