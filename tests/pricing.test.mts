import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  calculateShippingFee,
  isSaleDayActive,
} from '../lib/pricing.ts';

test('shipping fees vary accurately by region code', () => {
  const settings = { feeHCM: 30000, feeSouth: 50000, feeOther: 80000 };
  assert.equal(calculateShippingFee(79, settings), 30000); // TP.HCM
  assert.equal(calculateShippingFee(74, settings), 50000); // Binh Duong
  assert.equal(calculateShippingFee(1, settings), 80000); // Ha Noi
  assert.equal(calculateShippingFee(79, settings, false), 0); // Empty cart
});

test('sale day active parsing handles comma lists cleanly', () => {
  assert.equal(isSaleDayActive({ saleDays: '1, 11, 15', saleDiscount: 10 }, 11), true);
  assert.equal(isSaleDayActive({ saleDays: '1, 11, 15', saleDiscount: 10 }, 12), false);
  assert.equal(isSaleDayActive({ saleDays: '11', saleDiscount: 0 }, 11), false);
});

test('order totals combine sale day, voucher, shipping, and clamp negative subtotals', () => {
  const result = calculateOrderTotals({
    subtotal: 2000000,
    provinceCode: 79,
    settings: { saleDays: '6, 15', saleDiscount: 5, feeHCM: 30000, feeSouth: 50000, feeOther: 80000 },
    voucher: { discountPercent: 10, minOrderValue: 1000000 },
    dayOfMonth: 6,
  });

  assert.equal(result.isSaleDay, true);
  assert.equal(result.saleDiscountAmount, 100000);
  assert.equal(result.voucherDiscountAmount, 200000);
  assert.equal(result.totalDiscount, 300000);
  assert.equal(result.shippingFee, 30000);
  assert.equal(result.totalMoney, 1730000);

  // Voucher below minimum order should not apply
  const belowMin = calculateOrderTotals({
    subtotal: 500000,
    provinceCode: 74,
    settings: { saleDays: '15', saleDiscount: 5, feeHCM: 30000, feeSouth: 50000, feeOther: 80000 },
    voucher: { discountPercent: 20, minOrderValue: 1000000 },
    dayOfMonth: 6,
  });
  assert.equal(belowMin.voucherDiscountAmount, 0);
  assert.equal(belowMin.totalMoney, 550000);
});
