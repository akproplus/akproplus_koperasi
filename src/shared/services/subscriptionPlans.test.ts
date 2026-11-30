import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BILLING_BANK_ACCOUNT,
  PAYMENT_CHANNELS,
  buildBillingCheckoutPayload,
  buildWhatsAppPaymentRequestText,
  buildWhatsAppPaymentUrl,
  calculateSubscriptionQuote,
} from './subscriptionPlans';

test('trial plan grants 1 free month at Rp 0', () => {
  const quote = calculateSubscriptionQuote('trial', 'monthly', new Date('2026-11-26'));
  assert.equal(quote.finalPayableAmount, 0);
  assert.equal(quote.effectiveMonthlyPrice, 0);
  assert.equal(quote.strikethroughTotal, 149000);
  assert.equal(quote.validUntilIso, '2026-12-26');
});

test('monthly promo prices match Basic 149k, Pro 349k, Ultimate 599k', () => {
  assert.equal(calculateSubscriptionQuote('basic', 'monthly').finalPayableAmount, 149000);
  assert.equal(calculateSubscriptionQuote('pro', 'monthly').finalPayableAmount, 349000);
  assert.equal(calculateSubscriptionQuote('ultimate', 'monthly').finalPayableAmount, 599000);
});

test('quarterly billing applies 5% discount over 3 months', () => {
  const basicQ = calculateSubscriptionQuote('basic', 'quarterly');
  // 149.000 * 3 = 447.000; 5% = 22.350 -> 424.650
  assert.equal(basicQ.baseTotalBeforeDiscount, 447000);
  assert.equal(basicQ.finalPayableAmount, 424650);
  assert.equal(basicQ.months, 3);

  const proQ = calculateSubscriptionQuote('pro', 'quarterly');
  assert.equal(proQ.finalPayableAmount, 994650);
});

test('annual billing applies 10% discount over 12 months', () => {
  const proA = calculateSubscriptionQuote('pro', 'annual');
  // 349.000 * 12 = 4.188.000; 10% = 418.800 -> 3.769.200
  assert.equal(proA.baseTotalBeforeDiscount, 4188000);
  assert.equal(proA.finalPayableAmount, 3769200);
  assert.equal(proA.effectiveMonthlyPrice, 314100);

  const ultA = calculateSubscriptionQuote('ultimate', 'annual');
  // 599.000 * 12 = 7.188.000; 10% = 718.800 -> 6.469.200
  assert.equal(ultA.finalPayableAmount, 6469200);
});

test('buildBillingCheckoutPayload defaults to single Bank Neo Commerce VA channel', () => {
  const payload = buildBillingCheckoutPayload({
    tenantCode: 'KMS-001',
    planId: 'pro',
    billingCycle: 'annual',
    customerEmail: 'admin@koperasi.id',
    customerName: 'Koperasi Sejahtera',
  });
  assert.equal(payload.grossAmount, 3769200);
  assert.equal(payload.paymentChannel, 'va_bnc');
  assert.ok(payload.orderId.startsWith('AKPRO-KMS-001-'));
});

test('billing uses single Bank Neo Commerce VA 9010008431717703109 under PT Aksa Karya Profesional', () => {
  assert.equal(PAYMENT_CHANNELS.length, 1);
  assert.equal(BILLING_BANK_ACCOUNT.bankName, 'Bank Neo Commerce');
  assert.equal(BILLING_BANK_ACCOUNT.accountNumber, '9010008431717703109');
  assert.equal(BILLING_BANK_ACCOUNT.accountHolder, 'PT Aksa Karya Profesional');
  assert.equal(BILLING_BANK_ACCOUNT.whatsappDisplay, '085195522551');
  assert.equal(PAYMENT_CHANNELS[0].accountLabel, '9010008431717703109');
  assert.equal(PAYMENT_CHANNELS[0].accountHolder, 'PT Aksa Karya Profesional');
});

test('WhatsApp payment request encodes selected plan, VA, and official WhatsApp number 6285195522551', () => {
  const msg = buildWhatsAppPaymentRequestText({
    cooperativeName: 'Koperasi Maju Bersama',
    customerEmail: 'pengurus@majubersama.id',
    planId: 'pro',
    billingCycle: 'annual',
    notes: 'Butuh 4 user kasir',
  });
  assert.ok(msg.includes('Koperasi Maju Bersama'));
  assert.ok(msg.includes('AKPRO+ Pro'));
  assert.ok(msg.includes('Bank Neo Commerce'));
  assert.ok(msg.includes('9010008431717703109'));
  assert.ok(msg.includes('PT Aksa Karya Profesional'));
  assert.ok(msg.includes('Butuh 4 user kasir'));

  const url = buildWhatsAppPaymentUrl(msg);
  assert.ok(url.startsWith('https://wa.me/6285195522551?text='));
});
