export const SOUTH_PROVINCE_CODES = [70, 72, 74, 75, 77, 80, 82, 83, 84, 86, 87, 89, 91, 92, 93, 94, 95, 96];

export interface PricingSettings {
  saleDays?: string;
  saleDiscount?: number;
  feeHCM?: number;
  feeSouth?: number;
  feeOther?: number;
}

export interface VoucherPricingInput {
  discountPercent?: number;
  discountAmount?: number;
  minOrderValue?: number;
}

export interface OrderPricingResult {
  subtotal: number;
  isSaleDay: boolean;
  saleDiscountAmount: number;
  voucherDiscountAmount: number;
  totalDiscount: number;
  shippingFee: number;
  totalMoney: number;
}

/** Return true if current day of month matches configured sale days and positive discount. */
export function isSaleDayActive(settings: PricingSettings, dayOfMonth = new Date().getDate()): boolean {
  const discount = Number(settings.saleDiscount || 0);
  if (discount <= 0) return false;
  const days = String(settings.saleDays || '')
    .split(',')
    .map((part) => parseInt(part.trim(), 10))
    .filter((num) => !Number.isNaN(num));
  return days.includes(dayOfMonth);
}

/** Calculate shipping fee from destination province code (79 = Ho Chi Minh City). */
export function calculateShippingFee(
  provinceCode: number | null | undefined,
  settings: PricingSettings,
  hasItems = true
): number {
  if (!hasItems) return 0;
  const feeHCM = Number(settings.feeHCM ?? 30000);
  const feeSouth = Number(settings.feeSouth ?? 50000);
  const feeOther = Number(settings.feeOther ?? 80000);
  if (!provinceCode || provinceCode === 79) return feeHCM;
  if (SOUTH_PROVINCE_CODES.includes(provinceCode)) return feeSouth;
  return feeOther;
}

/** Calculate subtotal, sale discount, voucher discount, shipping fee, and clamped total. */
export function calculateOrderTotals(params: {
  subtotal: number;
  provinceCode?: number | null;
  settings: PricingSettings;
  voucher?: VoucherPricingInput | null;
  dayOfMonth?: number;
}): OrderPricingResult {
  const subtotal = Math.max(0, Number(params.subtotal || 0));
  const isSaleDay = isSaleDayActive(params.settings, params.dayOfMonth);
  const saleDiscountAmount = isSaleDay
    ? Math.round((subtotal * Number(params.settings.saleDiscount || 0)) / 100)
    : 0;

  let voucherDiscountAmount = 0;
  if (params.voucher && subtotal >= Number(params.voucher.minOrderValue || 0)) {
    voucherDiscountAmount = params.voucher.discountAmount
      ? Math.round(Number(params.voucher.discountAmount))
      : Math.round((subtotal * Number(params.voucher.discountPercent || 0)) / 100);
  }

  const totalDiscount = saleDiscountAmount + voucherDiscountAmount;
  const shippingFee = calculateShippingFee(params.provinceCode, params.settings, subtotal > 0);
  const totalMoney = Math.max(0, subtotal - totalDiscount) + shippingFee;

  return {
    subtotal,
    isSaleDay,
    saleDiscountAmount,
    voucherDiscountAmount,
    totalDiscount,
    shippingFee,
    totalMoney,
  };
}
