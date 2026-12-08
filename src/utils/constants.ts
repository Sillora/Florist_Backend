// src/utils/constants.ts
export const FREE_SHIP_MIN = 150000; // Gratis ongkir min. belanja (sesuai UI)
export const SHIP_FEE = 12000;       // Ongkir normal
export const MIN_TOPUP = 10000;
export const POINTS_PER_RP = 10000;  // 1 poin per Rp10.000

export const shipFor = (subtotal: number): number =>
  subtotal >= FREE_SHIP_MIN || subtotal === 0 ? 0 : SHIP_FEE;