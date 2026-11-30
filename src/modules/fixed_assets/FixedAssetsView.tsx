import React, { useState } from 'react';
import { Plus, Calculator } from 'lucide-react';
import {
  Button,
  CurrencyField,
  DataTable,
  DateField,
  Modal,
  NumberField,
  PageHeader,
  SelectField,
  StatCard,
  TextField,
  formatDateID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';
import { calculateMonthlyDepreciation } from '../../shared/services/accountingEngine';

export const FixedAssetsView: React.FC = () => {
  const { state, addFixedAsset, runMonthlyDepreciation } = useErp();
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    assetCode: `ATB-00${state.fixedAssets.length + 1}`,
    name: '',
    category: 'Berwujud' as 'Berwujud' | 'Tidak Berwujud',
    assetClass: 'Peralatan Kantor',
    acquisitionDate: new Date().toISOString().slice(0, 10),
    acquisitionCost: 12000000,
    usefulLifeMonths: 48,
    residualValue: 1000000,
    method: 'Garis Lurus' as 'Garis Lurus' | 'Saldo Menurun',
  });

  const totalCost = state.fixedAssets.reduce((s, a) => s + a.acquisitionCost, 0);
  const totalAccum = state.fixedAssets.reduce((s, a) => s + a.accumulatedDepreciation, 0);
  const totalBook = totalCost - totalAccum;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addFixedAsset({
      ...form,
      coaAssetCode: form.category === 'Berwujud' ? '1210' : '1220',
      coaAccumCode: form.category === 'Berwujud' ? '1211' : '1221',
      coaExpenseCode: '6103',
    });
    setModalOpen(false);
    setForm({ ...form, name: '' });
  };

  return (
    <div>
      <PageHeader
        moduleCode="09 · fixed_assets"
        title="Manajemen Aset Tetap (Berwujud & Tidak Berwujud)"
        description="Daftar aset tetap berwujud & lisensi/aset tak berwujud, perhitungan penyusutan/amortisasi otomatis, dan posting jurnal bulanan."
        actions={
          <div className="d-flex gap-2">
            <Button variant="outline" size="sm" icon={<Calculator size={15} />} onClick={runMonthlyDepreciation}>
              Posting Penyusutan Bulanan
            </Button>
            <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
              Tambah Aset
            </Button>
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Harga Perolehan" value={formatRupiah(totalCost)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Akumulasi Penyusutan / Amortisasi" value={formatRupiah(totalAccum)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Nilai Buku Bersih" value={formatRupiah(totalBook)} tone="positive" />
        </div>
      </div>

      <DataTable
        data={state.fixedAssets}
        keyExtractor={(a) => a.id}
        searchPlaceholder="Cari kode atau nama aset..."
        searchFields={(a) => `${a.assetCode} ${a.name} ${a.category} ${a.assetClass}`}
        filterTabs={[
          { id: 'all', label: 'Semua Aset' },
          { id: 'tangible', label: 'Berwujud', predicate: (a) => a.category === 'Berwujud' },
          { id: 'intangible', label: 'Tidak Berwujud', predicate: (a) => a.category === 'Tidak Berwujud' },
        ]}
        columns={[
          {
            key: 'code',
            header: 'Kode & Tanggal',
            render: (a) => (
              <div>
                <div className="font-mono-tabular text-xs fw-semibold">{a.assetCode}</div>
                <div className="text-xs text-slate-500">{formatDateID(a.acquisitionDate)}</div>
              </div>
            ),
          },
          {
            key: 'name',
            header: 'Nama Aset',
            render: (a) => (
              <div>
                <div className="fw-medium">{a.name}</div>
                <div className="text-xs text-slate-500">{a.category} · {a.assetClass} · {a.method}</div>
              </div>
            ),
          },
          { key: 'cost', header: 'Harga Perolehan', align: 'right', render: (a) => formatRupiah(a.acquisitionCost) },
          { key: 'accum', header: 'Akum. Penyusutan', align: 'right', render: (a) => formatRupiah(a.accumulatedDepreciation) },
          {
            key: 'book',
            header: 'Nilai Buku',
            align: 'right',
            render: (a) => <span className="fw-semibold">{formatRupiah(a.acquisitionCost - a.accumulatedDepreciation)}</span>,
          },
          {
            key: 'monthly',
            header: 'Beban / Bulan',
            align: 'right',
            render: (a) =>
              formatRupiah(
                calculateMonthlyDepreciation(
                  a.acquisitionCost,
                  a.residualValue,
                  a.usefulLifeMonths,
                  a.method,
                  a.accumulatedDepreciation
                )
              ),
          },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Daftarkan Aset Tetap Baru">
        <form onSubmit={handleSubmit}>
          <div className="row g-2">
            <div className="col-5">
              <TextField label="Kode Aset" value={form.assetCode} onChange={(e) => setForm({ ...form, assetCode: e.target.value })} required />
            </div>
            <div className="col-7">
              <SelectField
                label="Jenis Aset"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                options={[
                  { value: 'Berwujud', label: 'Aset Tetap Berwujud' },
                  { value: 'Tidak Berwujud', label: 'Aset Tidak Berwujud' },
                ]}
              />
            </div>
          </div>
          <TextField label="Nama Aset" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <div className="row g-2">
            <div className="col-6">
              <TextField label="Kelompok Aset" value={form.assetClass} onChange={(e) => setForm({ ...form, assetClass: e.target.value })} />
            </div>
            <div className="col-6">
              <DateField label="Tanggal Perolehan" value={form.acquisitionDate} onChange={(e) => setForm({ ...form, acquisitionDate: e.target.value })} />
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <CurrencyField label="Harga Perolehan" value={form.acquisitionCost} onChange={(v) => setForm({ ...form, acquisitionCost: v })} required />
            </div>
            <div className="col-6">
              <CurrencyField label="Nilai Residu" value={form.residualValue} onChange={(v) => setForm({ ...form, residualValue: v })} />
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <NumberField label="Masa Manfaat (Bulan)" value={form.usefulLifeMonths} onChange={(v) => setForm({ ...form, usefulLifeMonths: v })} required />
            </div>
            <div className="col-6">
              <SelectField
                label="Metode Penyusutan"
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value as any })}
                options={[
                  { value: 'Garis Lurus', label: 'Garis Lurus' },
                  { value: 'Saldo Menurun', label: 'Saldo Menurun' },
                ]}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan Aset</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
