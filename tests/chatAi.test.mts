import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGroundedFallbackReply,
  detectHumanHandoffIntent,
  matchRelevantProducts,
  parsePriceBudgetVnd,
} from '../lib/chatAi.ts';

const SAMPLE_PRODUCTS = [
  { id: '1', name: 'Camera Wifi Kbone H21P', price: 520000, sold: 12, quantity: 15, category: 'Wifi' },
  { id: '2', name: 'Đầu ghi hình Hikvision DS-7204HGHI', price: 1250000, sold: 11, quantity: 8, category: 'Đầu ghi' },
  { id: '3', name: 'Camera IP thân ngoài trời 4K', price: 2400000, sold: 6, quantity: 5, category: 'Camera IP' },
  { id: '4', name: 'Switch 5 cổng TP-Link LS1005G', price: 250000, sold: 2, quantity: 20, category: 'Switch' },
];

test('detectHumanHandoffIntent identifies Vietnamese and English live-agent requests', () => {
  assert.equal(detectHumanHandoffIntent('Cho tôi gặp người bán tư vấn lắp đặt'), true);
  assert.equal(detectHumanHandoffIntent('Muốn chat với nhân viên shop'), true);
  assert.equal(detectHumanHandoffIntent('Talk to human please'), true);
  assert.equal(detectHumanHandoffIntent('Có camera wifi nào dưới 1 triệu không?'), false);
});

test('parsePriceBudgetVnd parses Vietnamese budget expressions accurately', () => {
  assert.deepEqual(parsePriceBudgetVnd('camera dưới 1 triệu'), { max: 1_000_000 });
  assert.deepEqual(parsePriceBudgetVnd('tìm loại dưới 500k'), { max: 500_000 });
  assert.deepEqual(parsePriceBudgetVnd('từ 1 đến 3 triệu'), { min: 1_000_000, max: 3_000_000 });
  assert.deepEqual(parsePriceBudgetVnd('trên 2 triệu'), { min: 2_000_000 });
});

test('matchRelevantProducts prioritizes keyword and price budget matches', () => {
  const wifiUnder1m = matchRelevantProducts('camera wifi dưới 1 triệu', SAMPLE_PRODUCTS, 2);
  assert.ok(wifiUnder1m.length >= 1);
  assert.equal(wifiUnder1m[0].id, '1');

  const dvr = matchRelevantProducts('đầu ghi hikvision', SAMPLE_PRODUCTS, 2);
  assert.equal(dvr[0].id, '2');
});

test('buildGroundedFallbackReply answers shipping, vouchers, and product recommendations cleanly', () => {
  const shipReply = buildGroundedFallbackReply({
    message: 'Phí ship đi Hà Nội bao nhiêu?',
    matchedProducts: [],
    settings: { feeHCM: 30000, feeSouth: 50000, feeOther: 80000 },
  });
  assert.match(shipReply, /30\.000 đ/);
  assert.match(shipReply, /80\.000 đ/);

  const prodReply = buildGroundedFallbackReply({
    message: 'camera wifi',
    matchedProducts: matchRelevantProducts('camera wifi', SAMPLE_PRODUCTS, 2),
  });
  assert.match(prodReply, /Kbone H21P/);
});
