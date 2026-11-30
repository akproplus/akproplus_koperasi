import React from 'react';
import { ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  Button,
  DataTable,
  PageHeader,
  StatCard,
  formatDateTimeID,
  formatRupiah,
  formatNumberID,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';
import { computeFinancialStatements } from '../../shared/services/accountingEngine';
import { MODULE_MANIFESTS } from '../registry';

export const DashboardView: React.FC = () => {
  const { state, setActiveModule, hasPermission } = useErp();
  const finance = computeFinancialStatements(state.coa);

  const totalCash = state.cashAccounts.reduce((s, a) => s + a.balance, 0);
  const lowStockItems = state.items.filter((i) => i.stock <= i.minStock);
  const unpaidInvoices = state.salesInvoices.filter((i) => i.paymentStatus !== 'Lunas');

  return (
    <div>
      <PageHeader
        title={state.tenant.name}
        description={`Ringkasan eksekutif koperasi · Paket ${state.tenant.planName} · Peran aktif: ${state.activeRole.toUpperCase()}`}
        actions={
          <div className="d-flex gap-2">
            {hasPermission('pos', 'view') && (
              <Button variant="primary" size="sm" onClick={() => setActiveModule('pos')}>
                Buka PoS Kasir
              </Button>
            )}
            {hasPermission('accounting', 'view') && (
              <Button variant="outline" size="sm" onClick={() => setActiveModule('accounting')}>
                Laporan SHU & Neraca
              </Button>
            )}
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Total Kas & Bank"
            value={formatRupiah(totalCash)}
            detail={`${state.cashAccounts.length} rekening aktif`}
            tone="positive"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="SHU Berjalan"
            value={formatRupiah(finance.netShu)}
            detail={`Pendapatan ${formatRupiah(finance.totalRevenue)}`}
            tone={finance.netShu >= 0 ? 'positive' : 'danger'}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Total Aset Koperasi"
            value={formatRupiah(finance.totalAssets)}
            detail={finance.isBalanceSheetBalanced ? 'Neraca Seimbang' : 'Perlu Cek Neraca'}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Anggota & Piutang"
            value={`${formatNumberID(state.members.length)} Anggota`}
            detail={`${unpaidInvoices.length} faktur belum lunas`}
          />
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-8">
          <div className="bg-white border border-slate-200 rounded-xl p-4 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div>
                <h2 className="fs-6 fw-semibold text-slate-900 mb-0">Peta Modul Terintegrasi (17 Modul)</h2>
                <p className="text-xs text-slate-500 mb-0 mt-0.5">
                  Klik modul untuk membuka operasional. Akses disesuaikan otomatis dengan izin peran aktif.
                </p>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {MODULE_MANIFESTS.filter((m) => m.id !== 'dashboard' && hasPermission(m.id, 'view')).length} / 17 modul aktif
              </span>
            </div>

            <div className="row g-2">
              {MODULE_MANIFESTS.filter((m) => m.id !== 'dashboard').map((mod) => {
                const allowed = hasPermission(mod.id, 'view');
                return (
                  <div key={mod.id} className="col-12 col-md-6">
                    <button
                      type="button"
                      disabled={!allowed}
                      onClick={() => setActiveModule(mod.id)}
                      className={`w-100 text-start p-2.5 rounded-lg border d-flex align-items-center justify-content-between transition-colors ${
                        allowed
                          ? 'bg-white border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0 pe-2">
                        <div className="text-sm fw-semibold text-truncate">{mod.label}</div>
                        <div className="text-xs text-slate-500 text-truncate">{mod.shortDesc}</div>
                      </div>
                      <ArrowRight size={15} className={allowed ? 'text-emerald-700 shrink-0' : 'text-slate-300 shrink-0'} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 h-100 d-flex flex-column justify-content-between gap-3">
            <div>
              <h2 className="fs-6 fw-semibold text-slate-900 mb-3">Status Kontrol Lintas Modul</h2>
              <div className="d-flex flex-column gap-2.5">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 d-flex align-items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-emerald-700 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs fw-semibold text-slate-900">Accounting Engine</div>
                    <div className="text-xs text-slate-600">
                      {state.journals.length} jurnal terposting · Neraca{' '}
                      {finance.isBalanceSheetBalanced ? 'seimbang' : 'selisih'}.
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 d-flex align-items-start gap-2.5">
                  <AlertCircle
                    size={16}
                    className={`${lowStockItems.length > 0 ? 'text-amber-600' : 'text-emerald-700'} mt-0.5 shrink-0`}
                  />
                  <div>
                    <div className="text-xs fw-semibold text-slate-900">Pengawasan Stok Gudang</div>
                    <div className="text-xs text-slate-600">
                      {lowStockItems.length === 0
                        ? 'Seluruh item persediaan di atas batas minimum.'
                        : `${lowStockItems.length} item mendekati batas stok minimum.`}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 d-flex align-items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-emerald-700 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs fw-semibold text-slate-900">Kesiapan Database Backend</div>
                    <div className="text-xs text-slate-600">
                      Adapter REST API /api/v1/* aktif · Tenant {state.tenant.code}.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-top border-slate-200 d-flex justify-content-between align-items-center text-xs text-slate-500">
              <span>Kuota User: {state.users.length}/{state.tenant.maxUsers}</span>
              <span>Tahun Buku {state.tenant.fiscalYearStart.slice(0, 4)}</span>
            </div>
          </div>
        </div>
      </div>

      <h2 className="fs-6 fw-semibold text-slate-900 mb-2">Aktivitas Lintas Modul Terbaru</h2>
      <DataTable
        data={state.auditLogs.slice(0, 8)}
        keyExtractor={(r) => r.id}
        pageSize={5}
        columns={[
          {
            key: 'time',
            header: 'Waktu',
            render: (r) => <span className="text-xs text-slate-600 tabular-nums">{formatDateTimeID(r.timestamp)}</span>,
          },
          {
            key: 'actor',
            header: 'Pengguna',
            render: (r) => (
              <div>
                <div className="text-sm fw-medium text-slate-900">{r.actorName}</div>
                <div className="text-xs text-slate-500">{r.actorRole.toUpperCase()}</div>
              </div>
            ),
          },
          {
            key: 'module',
            header: 'Modul',
            render: (r) => <span className="text-xs fw-semibold text-emerald-700">{r.moduleId}</span>,
          },
          {
            key: 'summary',
            header: 'Ringkasan Aktivitas',
            render: (r) => <span className="text-sm text-slate-700">{r.summary}</span>,
          },
        ]}
      />
    </div>
  );
};
