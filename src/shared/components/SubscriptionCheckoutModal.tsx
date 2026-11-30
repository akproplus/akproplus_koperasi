import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';
import { formatDateID, formatRupiah } from '../utils/numberFormat';
import {
  BILLING_BANK_ACCOUNT,
  BILLING_CYCLES,
  BillingCycle,
  PaymentChannelId,
  SUBSCRIPTION_PLANS,
  SubscriptionPlanId,
  buildWhatsAppPaymentRequestText,
  buildWhatsAppPaymentUrl,
  calculateSubscriptionQuote,
} from '../services/subscriptionPlans';

interface SubscriptionCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlanId?: SubscriptionPlanId;
  initialCycle?: BillingCycle;
  cooperativeName: string;
  customerEmail: string;
  onConfirmPayment: (params: {
    planId: SubscriptionPlanId;
    billingCycle: BillingCycle;
    paymentChannel: PaymentChannelId;
  }) => Promise<void>;
}

export const SubscriptionCheckoutModal: React.FC<SubscriptionCheckoutModalProps> = ({
  isOpen,
  onClose,
  initialPlanId = 'pro',
  initialCycle = 'annual',
  cooperativeName,
  customerEmail,
  onConfirmPayment,
}) => {
  const [planId, setPlanId] = useState<SubscriptionPlanId>(initialPlanId);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [coopInput, setCoopInput] = useState(cooperativeName);
  const [emailInput, setEmailInput] = useState(customerEmail);
  const [notes, setNotes] = useState('');
  const [copiedVa, setCopiedVa] = useState(false);
  const [processing, setProcessing] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setPlanId(initialPlanId);
      setCycle(initialCycle);
      setCoopInput(cooperativeName);
      setEmailInput(customerEmail);
      setNotes('');
      setCopiedVa(false);
    }
  }, [isOpen, initialPlanId, initialCycle, cooperativeName, customerEmail]);

  const quote = calculateSubscriptionQuote(planId, cycle);

  const whatsappText = useMemo(
    () =>
      buildWhatsAppPaymentRequestText({
        cooperativeName: coopInput.trim() || cooperativeName,
        customerEmail: emailInput.trim() || customerEmail,
        planId,
        billingCycle: cycle,
        notes,
      }),
    [coopInput, cooperativeName, emailInput, customerEmail, planId, cycle, notes]
  );

  const whatsappUrl = useMemo(() => buildWhatsAppPaymentUrl(whatsappText), [whatsappText]);

  const handleCopyVa = async () => {
    try {
      await navigator.clipboard.writeText(BILLING_BANK_ACCOUNT.accountNumber);
      setCopiedVa(true);
      window.setTimeout(() => setCopiedVa(false), 2000);
    } catch {
      setCopiedVa(false);
    }
  };

  const handleSimulateActivation = async () => {
    setProcessing(true);
    try {
      await onConfirmPayment({
        planId,
        billingCycle: cycle,
        paymentChannel: 'va_bnc',
      });
      onClose();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Aktivasi & Pembayaran Langganan AKPRO+"
      subtitle={`Tenant: ${coopInput || cooperativeName || 'Koperasi Baru'} · ${emailInput || customerEmail || '-'}`}
      size="lg"
    >
      <div className="row g-3">
        <div className="col-12 col-md-7">
          <div className="mb-3">
            <div className="text-xs fw-semibold text-slate-700 mb-1.5">1. Pilih Paket Langganan</div>
            <div className="d-grid gap-2" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
              {SUBSCRIPTION_PLANS.map((p) => {
                const active = p.id === planId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlanId(p.id)}
                    className={`text-start p-2.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-emerald-700 bg-emerald-50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs fw-bold">{p.name}</div>
                    <div className="d-flex align-items-baseline gap-1.5 mt-0.5">
                      <span className="text-xs text-slate-400 text-decoration-line-through font-mono-tabular">
                        {formatRupiah(p.regularMonthlyPrice)}
                      </span>
                      <span className="text-xs fw-bold text-emerald-700 font-mono-tabular">
                        {p.promoMonthlyPrice === 0 ? 'Gratis' : `${formatRupiah(p.promoMonthlyPrice)}/bln`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {planId !== 'trial' && (
            <div className="mb-3">
              <div className="text-xs fw-semibold text-slate-700 mb-1.5">2. Pilih Periode Tagihan</div>
              <div className="d-flex flex-wrap gap-2">
                {BILLING_CYCLES.map((c) => {
                  const active = c.id === cycle;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCycle(c.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs fw-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {c.label}
                      {c.badgeText ? ` (${c.badgeText})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="border border-slate-200 rounded-xl p-3 bg-white">
            <div className="text-xs fw-semibold text-slate-800 mb-2">
              {planId === 'trial' ? '2.' : '3.'} Lengkapi Data Koperasi untuk Pengajuan
            </div>

            <div className="row g-2">
              <div className="col-12 col-sm-6">
                <label htmlFor="checkout-coop-name" className="form-label text-xs fw-medium text-slate-700 mb-1">
                  Nama Koperasi / Badan Usaha
                </label>
                <input
                  id="checkout-coop-name"
                  type="text"
                  value={coopInput}
                  onChange={(e) => setCoopInput(e.target.value)}
                  placeholder="Masukkan nama koperasi Anda"
                  className="form-control form-control-sm border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div className="col-12 col-sm-6">
                <label htmlFor="checkout-email" className="form-label text-xs fw-medium text-slate-700 mb-1">
                  Email Aktif Koperasi
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="admin@koperasianda.id"
                  className="form-control form-control-sm border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div className="col-12">
                <label htmlFor="checkout-notes" className="form-label text-xs fw-medium text-slate-700 mb-1">
                  Kebutuhan / Catatan Tambahan (Opsional)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Mis. 3 unit usaha, butuh migrasi saldo awal & pelatihan kasir"
                  className="form-control form-control-sm border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-5">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 h-100 d-flex flex-column justify-content-between">
            <div>
              <div className="text-xs fw-semibold text-slate-500 mb-1.5">Ringkasan Tagihan</div>
              <div className="fw-bold text-slate-900 fs-6">{quote.plan.name}</div>
              <div className="text-xs text-slate-600 mb-2.5">
                Periode: {quote.plan.id === 'trial' ? '1 Bulan Pertama (30 Hari)' : quote.cycle.label} · Aktif s/d{' '}
                {formatDateID(quote.validUntilIso)}
              </div>

              <div className="border-top border-bottom border-slate-200 py-2 mb-3 d-flex flex-column gap-1.5 text-xs">
                <div className="d-flex justify-content-between text-slate-500">
                  <span>Harga Reguler</span>
                  <span className="text-decoration-line-through font-mono-tabular">
                    {formatRupiah(quote.strikethroughTotal)}
                  </span>
                </div>
                <div className="d-flex justify-content-between text-emerald-700">
                  <span>Total Hemat Promo & Siklus</span>
                  <span className="font-mono-tabular fw-semibold">-{formatRupiah(quote.discountAmount)}</span>
                </div>
                <div className="d-flex justify-content-between text-slate-900 fw-bold fs-6 pt-1 border-top border-slate-200">
                  <span>Total Tagihan</span>
                  <span className="font-mono-tabular text-emerald-700">
                    {quote.finalPayableAmount === 0 ? 'Rp 0 (Gratis)' : formatRupiah(quote.finalPayableAmount)}
                  </span>
                </div>
              </div>

              {quote.finalPayableAmount > 0 ? (
                <div className="bg-white border border-emerald-200 rounded-lg p-3 mb-3">
                  <div className="d-flex align-items-center gap-1.5 text-xs fw-semibold text-slate-800 mb-2">
                    <Building2 size={14} className="text-emerald-700 shrink-0" />
                    <span>Rekening Pembayaran Resmi</span>
                  </div>

                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-md px-2.5 py-2 mb-2.5">
                    <div className="text-xs fw-semibold text-slate-700">
                      {BILLING_BANK_ACCOUNT.bankName}
                    </div>
                    <div className="d-flex align-items-center justify-content-between gap-2 mt-1">
                      <div>
                        <div className="text-xs text-slate-500">Virtual Account</div>
                        <div className="font-mono-tabular text-sm fw-bold text-emerald-800">
                          {BILLING_BANK_ACCOUNT.accountNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyVa}
                        className="btn btn-sm btn-akpro-outline px-2 py-1 text-xs d-inline-flex align-items-center gap-1 whitespace-nowrap"
                      >
                        {copiedVa ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedVa ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                    <div className="text-xs text-slate-700 fw-semibold mt-1">
                      a.n. {BILLING_BANK_ACCOUNT.accountHolder}
                    </div>
                  </div>

                  <ol className="list-unstyled ps-0 mb-0 text-xs text-slate-600 d-flex flex-column gap-1.5">
                    <li className="d-flex align-items-start gap-1.5">
                      <span className="fw-bold text-emerald-700 font-mono-tabular shrink-0">01.</span>
                      <span>Pilih paket dan siklus tagihan, lalu lengkapi nama koperasi serta email Anda.</span>
                    </li>
                    <li className="d-flex align-items-start gap-1.5">
                      <span className="fw-bold text-emerald-700 font-mono-tabular shrink-0">02.</span>
                      <span>
                        Kirim permintaan melalui WhatsApp resmi {BILLING_BANK_ACCOUNT.whatsappDisplay} dengan format pesan yang sudah terisi otomatis.
                      </span>
                    </li>
                    <li className="d-flex align-items-start gap-1.5">
                      <span className="fw-bold text-emerald-700 font-mono-tabular shrink-0">03.</span>
                      <span>
                        Admin AKPRO+ mengirimkan tautan pembayaran resmi ke rekening {BILLING_BANK_ACCOUNT.bankName} VA{' '}
                        {BILLING_BANK_ACCOUNT.accountNumber} a.n. {BILLING_BANK_ACCOUNT.accountHolder} dan mengaktifkan akun koperasi Anda di{' '}
                        <span className="fw-semibold text-slate-800">koperasi.akproplus.com</span>.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="bg-white border border-emerald-200 rounded-lg p-2.5 mb-3 d-flex gap-2 align-items-start">
                  <CheckCircle2 size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-700">
                    Paket Trial 1 bulan pertama dapat diajukan via WhatsApp atau langsung diaktifkan untuk mencoba simulasi ERP.
                  </div>
                </div>
              )}
            </div>

            <div className="d-flex flex-column gap-2">
              <div className="d-flex align-items-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck size={14} className="text-emerald-700 shrink-0" />
                <span>Verifikasi resmi PT Aksa Karya Profesional</span>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-akpro-primary w-100 d-inline-flex align-items-center justify-content-center gap-2 py-2 text-xs fw-semibold rounded-lg text-decoration-none"
              >
                <MessageCircle size={15} />
                <span>Kirim Permintaan via WhatsApp ({BILLING_BANK_ACCOUNT.whatsappDisplay})</span>
              </a>

              <Button
                variant="outline"
                size="sm"
                fullWidth
                loading={processing}
                onClick={handleSimulateActivation}
              >
                {quote.finalPayableAmount === 0
                  ? 'Aktifkan Simulasi Trial 1 Bulan'
                  : 'Aktifkan Simulasi Paket di ERP'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
