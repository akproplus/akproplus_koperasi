import React, { useState } from 'react';
import { PhoneCall, Mail, Info, CheckCircle2, ArrowRight } from 'lucide-react';
import {
  BrandLogo,
  Button,
  SelectField,
  TextField,
  formatRupiah,
} from '../../shared';
import { SubscriptionCheckoutModal } from '../../shared/components/SubscriptionCheckoutModal';
import { useErp } from '../../shared/services/erpStore';
import {
  BILLING_CYCLES,
  BillingCycle,
  SUBSCRIPTION_PLANS,
  SubscriptionPlanId,
  calculateSubscriptionQuote,
} from '../../shared/services/subscriptionPlans';
import { RoleKey } from '../../shared/types/erp';

export const AuthPage: React.FC = () => {
  const { state, loginSession, registerCooperative, activateSubscription, notify } = useErp();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('annual');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>('pro');
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [loginForm, setLoginForm] = useState({
    email: 'hendra@karyamandiri.coop.id',
    password: '••••••••',
    role: 'admin' as RoleKey,
  });

  const [regForm, setRegForm] = useState({
    cooperativeName: '',
    adminName: '',
    email: '',
    phone: '',
    password: '',
  });

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.email.trim()) {
      notify('error', 'Email Wajib Diisi');
      return;
    }
    loginSession(loginForm.email.trim(), loginForm.role);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regForm.cooperativeName.trim() || !regForm.adminName.trim() || !regForm.email.trim()) {
      notify('error', 'Lengkapi Data Pendaftaran', 'Nama koperasi, pengurus, dan email wajib diisi.');
      return;
    }

    if (selectedPlan === 'trial') {
      registerCooperative({
        cooperativeName: regForm.cooperativeName.trim(),
        adminName: regForm.adminName.trim(),
        email: regForm.email.trim(),
        phone: regForm.phone.trim() || '085195522551',
        planId: 'trial',
        billingCycle: 'monthly',
      });
      return;
    }

    setCheckoutOpen(true);
  };

  const handleCompletePaidRegistration = async (params: {
    planId: SubscriptionPlanId;
    billingCycle: BillingCycle;
    paymentChannel: any;
  }) => {
    if (authTab === 'register' && regForm.cooperativeName.trim()) {
      registerCooperative({
        cooperativeName: regForm.cooperativeName.trim(),
        adminName: regForm.adminName.trim() || 'Admin Koperasi',
        email: regForm.email.trim() || state.tenant.email,
        phone: regForm.phone.trim() || state.tenant.phone,
        planId: params.planId,
        billingCycle: params.billingCycle,
      });
    } else {
      await activateSubscription(params);
      loginSession(loginForm.email || state.tenant.email, loginForm.role);
    }
  };

  const activeCycleObj = BILLING_CYCLES.find((c) => c.id === selectedCycle) ?? BILLING_CYCLES[0];

  return (
    <div className="min-vh-100 bg-[#f8faf9] d-flex flex-column">
      {/* Top Bar */}
      <header className="bg-white border-bottom border-slate-200 px-3 px-md-5 py-3 d-flex align-items-center justify-content-between gap-4">
        <BrandLogo variant="logo" height={32} />
        <div className="d-flex align-items-center gap-3">
          <a
            href="https://wa.me/6285195522551"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs fw-medium text-slate-600 hover:text-emerald-700 text-decoration-none d-none d-sm-inline-flex align-items-center gap-1.5 whitespace-nowrap"
          >
            <PhoneCall size={14} className="text-emerald-700" />
            <span>WA 085195522551</span>
          </a>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loginSession('hendra@karyamandiri.coop.id', 'admin')}
          >
            Masuk Demo Langsung
          </Button>
        </div>
      </header>

      <main className="flex-grow-1 py-4 py-lg-5 px-3 px-md-5 mx-auto w-100" style={{ maxWidth: 1320 }}>
        {/* Development Status & Offline Availability Notice */}
        <div className="bg-white border border-emerald-200 rounded-xl p-3.5 p-md-4 mb-4">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-lg-7 d-flex align-items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 shrink-0 mt-0.5">
                <Info size={20} />
              </div>
              <div>
                <h1 className="fs-6 fw-bold text-slate-900 mb-1">
                  Aplikasi Berbasis Web/Online Dalam Tahap Pengembangan
                </h1>
                <p className="text-xs text-slate-600 mb-0 lh-base">
                  Halaman ini merupakan <strong>simulasi interaktif versi web/online</strong> yang menggambarkan alur sistem saat pengembangan selesai. Untuk penggunaan operasional koperasi saat ini,{' '}
                  <strong>aplikasi AKPRO+ berbasis offline telah berjalan dan siap digunakan</strong>. Hubungi tim kami untuk instalasi dan pendampingan.
                </p>
              </div>
            </div>
            <div className="col-12 col-lg-5 d-flex flex-wrap justify-content-lg-end gap-2">
              <a
                href="https://wa.me/6285195522551"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm btn-akpro-primary d-inline-flex align-items-center gap-2 px-3 py-2 text-xs fw-semibold rounded-lg text-decoration-none whitespace-nowrap"
              >
                <PhoneCall size={14} />
                <span>WhatsApp: 085195522551</span>
              </a>
              <a
                href="mailto:tanya@akproplus.com"
                className="btn btn-sm btn-akpro-outline d-inline-flex align-items-center gap-2 px-3 py-2 text-xs fw-semibold rounded-lg text-decoration-none whitespace-nowrap"
              >
                <Mail size={14} />
                <span>tanya@akproplus.com</span>
              </a>
            </div>
          </div>
        </div>

        <div className="row g-4 align-items-stretch">
          {/* Left: Auth Card (Masuk & Daftar) */}
          <div className="col-12 col-lg-5">
            <div className="bg-white border border-slate-200 rounded-xl p-4 h-100 d-flex flex-column justify-content-between">
              <div>
                <div className="d-flex p-1 bg-slate-100 rounded-lg gap-1 mb-4">
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`flex-grow-1 py-2 text-xs fw-semibold rounded-md border-0 transition-colors ${
                      authTab === 'login'
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'bg-transparent text-slate-600'
                    }`}
                  >
                    Masuk ke Akun
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`flex-grow-1 py-2 text-xs fw-semibold rounded-md border-0 transition-colors ${
                      authTab === 'register'
                        ? 'bg-white text-emerald-800 shadow-xs'
                        : 'bg-transparent text-slate-600'
                    }`}
                  >
                    Daftar Koperasi Baru
                  </button>
                </div>

                {authTab === 'login' ? (
                  <form onSubmit={handleLoginSubmit}>
                    <h2 className="fs-5 fw-bold text-slate-900 mb-1">Masuk Simulasi AKPRO+</h2>
                    <p className="text-xs text-slate-500 mb-3">
                      Gunakan akun demo yang sudah terisi atau email pengurus koperasi Anda.
                    </p>
                    <TextField
                      label="Email Pengguna"
                      type="email"
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      required
                    />
                    <TextField
                      label="Kata Sandi"
                      type="password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      required
                    />
                    <SelectField
                      label="Masuk Sebagai Peran"
                      value={loginForm.role}
                      onChange={(e) => setLoginForm({ ...loginForm, role: e.target.value as RoleKey })}
                      options={[
                        { value: 'admin', label: 'Admin (Akses Penuh 17 Modul)' },
                        { value: 'pengurus', label: 'Pengurus Koperasi' },
                        { value: 'pengawas', label: 'Pengawas & Audit' },
                        { value: 'staff', label: 'Staff Operasional / Kasir' },
                      ]}
                    />
                    <Button type="submit" variant="primary" fullWidth icon={<ArrowRight size={15} />}>
                      Masuk ke Simulasi ERP
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterSubmit}>
                    <h2 className="fs-5 fw-bold text-slate-900 mb-1">Daftar Koperasi Baru</h2>
                    <p className="text-xs text-slate-500 mb-3">
                      Pilih paket langganan di sebelah kanan, lalu lengkapi profil koperasi Anda.
                    </p>
                    <TextField
                      label="Nama Koperasi"
                      placeholder="Mis. Koperasi Konsumen Sejahtera Bersama"
                      value={regForm.cooperativeName}
                      onChange={(e) => setRegForm({ ...regForm, cooperativeName: e.target.value })}
                      required
                    />
                    <div className="row g-2">
                      <div className="col-6">
                        <TextField
                          label="Nama Pengurus / Admin"
                          placeholder="Nama lengkap"
                          value={regForm.adminName}
                          onChange={(e) => setRegForm({ ...regForm, adminName: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-6">
                        <TextField
                          label="No. WhatsApp"
                          placeholder="08xx-xxxx-xxxx"
                          value={regForm.phone}
                          onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        />
                      </div>
                    </div>
                    <TextField
                      label="Email Resmi"
                      type="email"
                      placeholder="admin@koperasianda.id"
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      required
                    />
                    <TextField
                      label="Buat Kata Sandi"
                      type="password"
                      placeholder="Minimal 8 karakter"
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      required
                    />

                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 mb-3 text-xs">
                      <div className="fw-semibold text-emerald-900">
                        Paket dipilih: {SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan)?.name}
                        {selectedPlan !== 'trial' ? ` (${activeCycleObj.label})` : ' (1 Bulan Gratis)'}
                      </div>
                      <div className="text-emerald-800 font-mono-tabular mt-0.5">
                        Total tagihan:{' '}
                        {formatRupiah(calculateSubscriptionQuote(selectedPlan, selectedCycle).finalPayableAmount)}
                      </div>
                    </div>

                    <Button type="submit" variant="primary" fullWidth icon={<ArrowRight size={15} />}>
                      {selectedPlan === 'trial'
                        ? 'Daftar & Aktifkan Trial 1 Bulan'
                        : 'Daftar & Lanjut Pembayaran'}
                    </Button>
                  </form>
                )}
              </div>

              <div className="pt-3 mt-3 border-top border-slate-200 text-xs text-slate-500">
                Butuh versi desktop/offline yang sudah siap pakai hari ini? Hubungi WhatsApp{' '}
                <strong className="text-slate-800">085195522551</strong> atau{' '}
                <strong className="text-slate-800">tanya@akproplus.com</strong>.
              </div>
            </div>
          </div>

          {/* Right: Subscription Plans & Promo Pricing */}
          <div className="col-12 col-lg-7">
            <div className="bg-white border border-slate-200 rounded-xl p-4 h-100">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3 pb-3 border-bottom border-slate-200">
                <div>
                  <h2 className="fs-5 fw-bold text-slate-900 mb-0">Paket Langganan AKPRO+</h2>
                  <p className="text-xs text-slate-500 mb-0 mt-0.5">
                    Gratis trial 1 bulan pertama · Promo peluncuran & hemat ekstra untuk pembayaran berkala.
                  </p>
                </div>

                {/* Billing Cycle Segmented Selector */}
                <div className="d-inline-flex p-1 bg-slate-100 rounded-lg gap-1" role="group" aria-label="Pilih periode tagihan">
                  {BILLING_CYCLES.map((c) => {
                    const active = c.id === selectedCycle;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCycle(c.id)}
                        className={`px-2.5 py-1.5 text-xs fw-semibold rounded-md border-0 whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-emerald-700 text-white'
                            : 'bg-transparent text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {c.label}
                        {c.discountPercent > 0 ? ` (-${c.discountPercent}%)` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="row g-3">
                {SUBSCRIPTION_PLANS.map((plan) => {
                  const quote = calculateSubscriptionQuote(plan.id, selectedCycle);
                  const isSelected = selectedPlan === plan.id;

                  return (
                    <div key={plan.id} className="col-12 col-sm-6">
                      <div
                        className={`p-3.5 rounded-xl border h-100 d-flex flex-column justify-content-between transition-colors ${
                          isSelected
                            ? 'border-emerald-700 bg-emerald-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div>
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                            <div className="fw-bold text-slate-900 fs-6">{plan.name}</div>
                            {plan.id === 'pro' && (
                              <span className="text-xs fw-semibold text-emerald-700">Populer</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mb-2.5">{plan.audience}</div>

                          {/* Promotional Strikethrough & Discounted Price */}
                          <div className="mb-3 pb-2.5 border-bottom border-slate-200">
                            <div className="text-xs text-slate-400 text-decoration-line-through font-mono-tabular">
                              {formatRupiah(plan.regularMonthlyPrice)} / bulan
                            </div>
                            <div className="d-flex align-items-baseline gap-1 mt-0.5">
                              <span className="fs-4 fw-bold text-emerald-700 font-mono-tabular">
                                {plan.id === 'trial'
                                  ? 'Rp 0'
                                  : formatRupiah(quote.effectiveMonthlyPrice)}
                              </span>
                              <span className="text-xs text-slate-500">
                                {plan.id === 'trial' ? '/ 1 bulan pertama' : '/ bulan'}
                              </span>
                            </div>
                            {plan.id !== 'trial' && selectedCycle !== 'monthly' && (
                              <div className="text-xs text-slate-600 mt-1 font-mono-tabular">
                                Tagihan {quote.cycle.label}:{' '}
                                <span className="text-decoration-line-through text-slate-400 me-1">
                                  {formatRupiah(quote.baseTotalBeforeDiscount)}
                                </span>
                                <span className="fw-semibold text-slate-900">
                                  {formatRupiah(quote.finalPayableAmount)}
                                </span>
                              </div>
                            )}
                          </div>

                          <ul className="list-unstyled mb-3 d-flex flex-column gap-1.5">
                            {plan.highlights.map((item) => (
                              <li key={item} className="d-flex align-items-start gap-1.5 text-xs text-slate-700">
                                <CheckCircle2 size={14} className="text-emerald-700 shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="d-flex gap-2">
                          <Button
                            variant={isSelected ? 'primary' : 'outline'}
                            size="sm"
                            fullWidth
                            onClick={() => {
                              setSelectedPlan(plan.id);
                              if (plan.id === 'trial') {
                                setAuthTab('register');
                              } else {
                                setCheckoutOpen(true);
                              }
                            }}
                          >
                            {plan.id === 'trial'
                              ? 'Pilih Trial 1 Bulan'
                              : 'Pilih & Bayar Paket'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>

      <SubscriptionCheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        initialPlanId={selectedPlan}
        initialCycle={selectedCycle}
        cooperativeName={regForm.cooperativeName || state.tenant.name}
        customerEmail={regForm.email || loginForm.email}
        onConfirmPayment={handleCompletePaidRegistration}
      />
    </div>
  );
};
