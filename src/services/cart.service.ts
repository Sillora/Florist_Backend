// src/services/cart.service.ts
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/api-error';
import { shipFor } from '../utils/constants';

const cartInclude = {
  items: {
    include: {
      product: { select: { id: true, name: true, icon: true, image_url: true, base_price: true, is_active: true } },
      variant: { select: { id: true, name: true, price_delta: true } },
    },
  },
  store: { select: { id: true, name: true, slug: true, is_open: true } },
};

const computeTotals = (cart: any) => {
  const items = cart.items.map((it: any) => {
    const unit = it.product.base_price + it.variant.price_delta;
    return {
      id: it.id,
      product_id: it.product_id,
      variant_id: it.variant_id,
      name: it.product.name,
      icon: it.product.icon,
      image_url: it.product.image_url,
      variant_name: it.variant.name,
      unit_price: unit,
      qty: it.qty,
      line_total: unit * it.qty,
    };
  });
  const subtotal = items.reduce((s: number, i: any) => s + i.line_total, 0);
  const shipping = shipFor(subtotal);
  return { items, subtotal, shipping, total: subtotal + shipping, count: items.reduce((s: number, i: any) => s + i.qty, 0) };
};

export const getCart = async (userId: string) => {
  const cart = await prisma.cart.findFirst({
    where: { user_id: userId },
    include: cartInclude,
  });
  if (!cart) return { store: null, ...computeTotals({ items: [] }) };
  return { id: cart.id, store: cart.store, ...computeTotals(cart) };
};

export const addToCart = async (userId: string, data: any) => {
  const product = await prisma.product.findUnique({
    where: { id: data.productId },
    include: { variants: true },
  });
  if (!product || !product.is_active) throw new ApiError(404, 'Produk tidak tersedia');

  const variant = product.variants.find((v) => v.id === data.variantId);
  if (!variant) throw new ApiError(404, 'Varian produk tidak ditemukan');
  if (variant.stock !== null && variant.stock < data.qty) throw new ApiError(400, 'Stok tidak mencukupi');

  // Ambil atau buat cart untuk (user, store)
  let cart = await prisma.cart.findFirst({ where: { user_id: userId, store_id: product.store_id } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { user_id: userId, store_id: product.store_id } });
  }

  await prisma.cartItem.upsert({
    where: {
      cart_id_product_id_variant_id: {
        cart_id: cart.id,
        product_id: data.productId,
        variant_id: data.variantId,
      },
    },
    update: { qty: Math.min(20, (await prisma.cartItem.findFirst({
      where: { cart_id: cart.id, product_id: data.productId, variant_id: data.variantId },
    }))!.qty + data.qty) },
    create: { cart_id: cart.id, product_id: data.productId, variant_id: data.variantId, qty: data.qty },
  });

  return await getCart(userId);
};

export const updateItemQty = async (userId: string, itemId: string, qty: number) => {
  const item = await prisma.cartItem.findUnique({ where: { id: itemId }, include: { cart: true } });
  if (!item || item.cart.user_id !== userId) throw new ApiError(404, 'Item keranjang tidak ditemukan');
  await prisma.cartItem.update({ where: { id: itemId }, data: { qty } });
  return await getCart(userId);
};

export const removeItem = async (userId: string, itemId: string) => {
  const item = await prisma.cartItem.findUnique({ where: { id: itemId }, include: { cart: true } });
  if (!item || item.cart.user_id !== userId) throw new ApiError(404, 'Item keranjang tidak ditemukan');
  await prisma.cartItem.delete({ where: { id: itemId } });
  return await getCart(userId);
};

export const clearCart = async (userId: string) => {
  await prisma.cartItem.deleteMany({ where: { cart: { user_id: userId } } });
  return await getCart(userId);
};