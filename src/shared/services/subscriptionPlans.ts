export type SubscriptionPlanId = 'trial' | 'basic' | 'pro' | 'ultimate';

export type BillingCycle = 'monthly' | 'quarterly' | 'annual';

export type PaymentChannelId = 'va_bnc';

export interface SubscriptionPlanSpec {
  id: SubscriptionPlanId;
  name: string;
  audience: string;
  regularMonthlyPrice: number; // Harga sebelum promo coret
  promoMonthlyPrice: number; // Harga promo bulanan (Basic 149rb, Pro 349rb, Ultimate 599rb)
  maxUsers: number;
  maxBranches: number;
  highlights: string[];
}

export interface BillingCycleOption {
  id: BillingCycle;
  label: string;
  months: number;
  discountPercent: number;
  badgeText?: string;
}

export const BILLING_CYCLES: BillingCycleOption[] = [
  {
    id: 'monthly',
    label: 'Bulanan',
    months: 1,
    discountPercent: 0,
  },
  {
    id: 'quarterly',
    label: 'Per 3 Bulan',
    months: 3,
    discountPercent: 5,
    badgeText: 'Hemat 5%',
  },
  {
    id: 'annual',
    label: 'Tahunan',
    months: 12,
    discountPercent: 10,
    badgeText: 'Hemat 10%',
  },
];

export const SUBSCRIPTION_PLANS: SubscriptionPlanSpec[] = [
  {
    id: 'trial',
    name: 'AKPRO+ Trial',
    audience: 'Evaluasi 1 bulan pertama koperasi baru',
    regularMonthlyPrice: 149000,
    promoMonthlyPrice: 0,
    maxUsers: 5,
    maxBranches: 1,
    highlights: [
      'Gratis 30 hari pertama (1 bulan penuh)',
      'Maksimal 5 pengguna & 1 unit usaha',
      'Akses simulasi 17 modul terintegrasi',
    ],
  },
  {
    id: 'basic',
    name: 'AKPRO+ Basic',
    audience: 'Untuk koperasi unit tunggal & waserda rintisan',
    regularMonthlyPrice: 199000,
    promoMonthlyPrice: 149000,
    maxUsers: 10,
    maxBranches: 2,
    highlights: [
      'Maksimal 10 pengguna & 2 unit usaha',
      'PoS Kasir, Persediaan, Penjualan & Akuntansi',
      'Laporan SHU & Neraca otomatis',
    ],
  },
  {
    id: 'pro',
    name: 'AKPRO+ Pro',
    audience: 'Untuk koperasi berkembang multi-unit usaha',
    regularMonthlyPrice: 449000,
    promoMonthlyPrice: 349000,
    maxUsers: 25,
    maxBranches: 6,
    highlights: [
      'Maksimal 25 pengguna & 6 unit usaha',
      'Seluruh 17 modul termasuk HRM, Pajak & Manufaktur',
      'Matriks RBAC dinamis Admin/Pengurus/Pengawas/Staff',
    ],
  },
  {
    id: 'ultimate',
    name: 'AKPRO+ Ultimate',
    audience: 'Untuk koperasi skala besar & sekunder',
    regularMonthlyPrice: 749000,
    promoMonthlyPrice: 599000,
    maxUsers: 100,
    maxBranches: 25,
    highlights: [
      'Maksimal 100 pengguna & 25 unit usaha',
      'Prioritas migrasi database & pendampingan cut-off',
      'Audit Trail lengkap & integrasi API kustom',
    ],
  },
];

export interface PricingQuote {
  plan: SubscriptionPlanSpec;
  cycle: BillingCycleOption;
  months: number;
  baseTotalBeforeDiscount: number; // Harga sebelum diskon siklus (atau harga coret total)
  strikethroughTotal: number; // Total harga reguler sebelum diskon promo & siklus
  effectiveMonthlyPrice: number;
  discountAmount: number;
  finalPayableAmount: number;
  validUntilIso: string;
}

export function calculateSubscriptionQuote(
  planId: SubscriptionPlanId,
  cycleId: BillingCycle,
  referenceDate = new Date()
): PricingQuote {
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[1];
  const cycle = BILLING_CYCLES.find((c) => c.id === cycleId) ?? BILLING_CYCLES[0];

  if (plan.id === 'trial') {
    const valid = new Date(referenceDate);
    valid.setMonth(valid.getMonth() + 1);
    return {
      plan,
      cycle: BILLING_CYCLES[0],
      months: 1,
      baseTotalBeforeDiscount: 0,
      strikethroughTotal: plan.regularMonthlyPrice,
      effectiveMonthlyPrice: 0,
      discountAmount: plan.regularMonthlyPrice,
      finalPayableAmount: 0,
      validUntilIso: valid.toISOString().slice(0, 10),
    };
  }

  const baseTotalBeforeDiscount = plan.promoMonthlyPrice * cycle.months;
  const strikethroughTotal = plan.regularMonthlyPrice * cycle.months;
  const cycleDiscount = Math.round((baseTotalBeforeDiscount * cycle.discountPercent) / 100);
  const finalPayableAmount = baseTotalBeforeDiscount - cycleDiscount;
  const effectiveMonthlyPrice = Math.round(finalPayableAmount / cycle.months);

  const valid = new Date(referenceDate);
  valid.setMonth(valid.getMonth() + cycle.months);

  return {
    plan,
    cycle,
    months: cycle.months,
    baseTotalBeforeDiscount,
    strikethroughTotal,
    effectiveMonthlyPrice,
    discountAmount: strikethroughTotal - finalPayableAmount,
    finalPayableAmount,
    validUntilIso: valid.toISOString().slice(0, 10),
  };
}

export const BILLING_BANK_ACCOUNT = {
  bankName: 'Bank Neo Commerce',
  accountNumber: '9010008431717703109',
  accountHolder: 'PT Aksa Karya Profesional',
  whatsappDisplay: '085195522551',
  whatsappE164: '6285195522551',
} as const;

export interface PaymentChannelInfo {
  id: PaymentChannelId;
  bankName: string;
  label: string;
  category: 'Virtual Account';
  accountLabel: string;
  accountHolder: string;
  instruction: string;
}

export const PAYMENT_CHANNELS: PaymentChannelInfo[] = [
  {
    id: 'va_bnc',
    bankName: BILLING_BANK_ACCOUNT.bankName,
    label: 'Bank Neo Commerce Virtual Account',
    category: 'Virtual Account',
    accountLabel: BILLING_BANK_ACCOUNT.accountNumber,
    accountHolder: BILLING_BANK_ACCOUNT.accountHolder,
    instruction:
      'Kirim permintaan aktivasi ke WhatsApp resmi 085195522551. Admin akan mengirimkan tautan/link pembayaran untuk diselesaikan ke Virtual Account Bank Neo Commerce 9010008431717703109 a.n. PT Aksa Karya Profesional.',
  },
];

export function buildWhatsAppPaymentRequestText(params: {
  cooperativeName: string;
  customerEmail: string;
  planId: SubscriptionPlanId;
  billingCycle: BillingCycle;
  notes?: string;
}): string {
  const quote = calculateSubscriptionQuote(params.planId, params.billingCycle);
  const amountText =
    quote.finalPayableAmount === 0
      ? 'Rp 0 (Gratis 1 Bulan Pertama)'
      : `Rp ${quote.finalPayableAmount.toLocaleString('id-ID')}`;
  const periodText =
    quote.plan.id === 'trial'
      ? 'Trial 1 Bulan Pertama'
      : `${quote.cycle.label} (${quote.months} bulan)`;

  const lines = [
    'Halo Admin AKPRO+,',
    '',
    'Saya ingin mengajukan aktivasi langganan AKPRO+ dengan rincian berikut:',
    `- Nama Koperasi: ${params.cooperativeName || 'Koperasi Baru'}`,
    `- Email Akun: ${params.customerEmail || '-'}`,
    `- Paket Dipilih: ${quote.plan.name}`,
    `- Periode Tagihan: ${periodText}`,
    `- Estimasi Total Tagihan: ${amountText}`,
    `- Rekening Tujuan: ${BILLING_BANK_ACCOUNT.bankName} · VA ${BILLING_BANK_ACCOUNT.accountNumber} (a.n. ${BILLING_BANK_ACCOUNT.accountHolder})`,
  ];

  if (params.notes && params.notes.trim()) {
    lines.push(`- Catatan Tambahan: ${params.notes.trim()}`);
  }

  lines.push(
    '',
    'Mohon dapat dikirimkan tautan/link pembayaran resmi untuk aktivasi paket tersebut. Terima kasih.'
  );

  return lines.join('\n');
}

export function buildWhatsAppPaymentUrl(messageText: string): string {
  return `https://wa.me/${BILLING_BANK_ACCOUNT.whatsappE164}?text=${encodeURIComponent(messageText)}`;
}

/**
 * Payload terstruktur siap diteruskan ke backend endpoint (/api/v1/platform/billing-checkout).
 */
export interface BackendBillingCheckoutPayload {
  orderId: string;
  tenantCode: string;
  planId: SubscriptionPlanId;
  billingCycle: BillingCycle;
  grossAmount: number;
  paymentChannel: PaymentChannelId;
  customerEmail: string;
  customerName: string;
}

export function buildBillingCheckoutPayload(params: {
  tenantCode: string;
  planId: SubscriptionPlanId;
  billingCycle: BillingCycle;
  paymentChannel?: PaymentChannelId;
  customerEmail: string;
  customerName: string;
}): BackendBillingCheckoutPayload {
  const quote = calculateSubscriptionQuote(params.planId, params.billingCycle);
  const stamp = Date.now().toString().slice(-6);
  return {
    orderId: `AKPRO-${params.tenantCode}-${stamp}`,
    tenantCode: params.tenantCode,
    planId: params.planId,
    billingCycle: params.billingCycle,
    grossAmount: quote.finalPayableAmount,
    paymentChannel: params.paymentChannel ?? 'va_bnc',
    customerEmail: params.customerEmail,
    customerName: params.customerName,
  };
}
