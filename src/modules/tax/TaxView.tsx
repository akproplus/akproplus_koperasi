import React from 'react';
import { CheckCircle } from 'lucide-react';
import {
  Button,
  DataTable,
  PageHeader,
  StatCard,
  formatDateID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const TaxView: React.FC = () => {
  const { state, payTaxRecord } = useErp();

  const ppnOut = state.taxRecords
    .filter((t) => t.taxType === 'PPN Keluaran')
    .reduce((s, t) => s + t.taxAmount, 0);
  const ppnIn = state.taxRecords
    .filter((t) => t.taxType === 'PPN Masukan')
    .reduce((s, t) => s + t.taxAmount, 0);
  const pph21Pending = state.taxRecords
    .filter((t) => t.taxType === 'PPh 21' && t.status === 'Terhitung')
    .reduce((s, t) => s + t.taxAmount, 0);

  return (
    <div>
      <PageHeader
        moduleCode="12 · tax"
        title="Manajemen Pajak Koperasi"
        description="Rekapitulasi otomatis PPN Keluaran (Penjualan/PoS), PPN Masukan (Pembelian), PPh 21 (Payroll), serta pencatatan penyetoran pajak."
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="PPN Keluaran Terkumpul" value={formatRupiah(ppnOut)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="PPN Masukan (Kredit Pajak)" value={formatRupiah(ppnIn)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="PPh 21 Belum Disetor"
            value={formatRupiah(pph21Pending)}
            tone={pph21Pending > 0 ? 'warning' : 'positive'}
          />
        </div>
      </div>

      <DataTable
        data={state.taxRecords}
        keyExtractor={(t) => t.id}
        searchPlaceholder="Cari jenis pajak atau referensi..."
        searchFields={(t) => `${t.taxType} ${t.referenceNo} ${t.period} ${t.sourceModule}`}
        filterTabs={[
          { id: 'all', label: 'Semua Pajak' },
          { id: 'pending', label: 'Belum Disetor', predicate: (t) => t.status === 'Terhitung' },
          { id: 'paid', label: 'Sudah Disetor', predicate: (t) => t.status === 'Disetor' },
        ]}
        columns={[
          {
            key: 'date',
            header: 'Masa & Tanggal',
            render: (t) => (
              <div>
                <div className="font-mono-tabular text-xs fw-semibold">{t.period}</div>
                <div className="text-xs text-slate-500">{formatDateID(t.date)}</div>
              </div>
            ),
          },
          { key: 'type', header: 'Jenis Pajak', render: (t) => <span className="fw-medium">{t.taxType}</span> },
          {
            key: 'src',
            header: 'Sumber Transaksi',
            render: (t) => (
              <span className="text-xs text-slate-600">
                {t.sourceModule} · <span className="font-mono-tabular">{t.referenceNo}</span>
              </span>
            ),
          },
          { key: 'dpp', header: 'DPP', align: 'right', render: (t) => formatRupiah(t.dpp) },
          { key: 'amt', header: 'Nominal Pajak', align: 'right', render: (t) => <span className="fw-bold">{formatRupiah(t.taxAmount)}</span> },
          {
            key: 'status',
            header: 'Status',
            render: (t) => (
              <span className={`text-xs fw-semibold ${t.status === 'Disetor' ? 'text-emerald-700' : 'text-amber-700'}`}>
                {t.status}
              </span>
            ),
          },
          {
            key: 'act',
            header: 'Aksi',
            align: 'right',
            render: (t) =>
              t.status === 'Terhitung' && t.taxType !== 'PPN Masukan' ? (
                <Button
                  size="sm"
                  variant="outline"
                  icon={<CheckCircle size={14} />}
                  onClick={() => payTaxRecord(t.id, state.cashAccounts[1]?.id || state.cashAccounts[0].id)}
                >
                  Setor Pajak
                </Button>
              ) : (
                <span className="text-xs text-slate-400">—</span>
              ),
          },
        ]}
      />
    </div>
  );
};
