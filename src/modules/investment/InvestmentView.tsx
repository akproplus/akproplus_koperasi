import React, { useState } from 'react';
import { Plus, TrendingUp } from 'lucide-react';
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
  formatPercentID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';
import { InvestmentPortfolio } from '../../shared/types/erp';

export const InvestmentView: React.FC = () => {
  const { state, addInvestment, recordInvestmentYield } = useErp();
  const [addModal, setAddModal] = useState(false);
  const [yieldModal, setYieldModal] = useState<string | null>(null);

  const [form, setForm] = useState({
    code: `INV-00${state.investments.length + 3}`,
    name: '',
    type: 'Deposito Bank' as InvestmentPortfolio['type'],
    partnerName: '',
    startDate: new Date().toISOString().slice(0, 10),
    maturityDate: '2027-11-26',
    principalAmount: 25000000,
    expectedYieldPercent: 8.5,
  });

  const [yieldAmount, setYieldAmount] = useState(500000);
  const [cashAccountId, setCashAccountId] = useState(state.cashAccounts[1]?.id || state.cashAccounts[0]?.id || '');

  const totalPrincipal = state.investments.reduce((s, i) => s + i.principalAmount, 0);
  const totalReturn = state.investments.reduce((s, i) => s + i.realizedReturn, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addInvestment(form);
    setAddModal(false);
    setForm({ ...form, name: '', partnerName: '' });
  };

  const handleRecordYield = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yieldModal) return;
    recordInvestmentYield(yieldModal, yieldAmount, cashAccountId);
    setYieldModal(null);
  };

  return (
    <div>
      <PageHeader
        moduleCode="15 · investment"
        title="Manajemen Investasi & Kerjasama"
        description="Pengelolaan penempatan dana koperasi (Deposito, SBN, Kemitraan Usaha Anggota) beserta pencatatan bagi hasil ke Kas/Bank & SHU."
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setAddModal(true)}>
            Tambah Investasi / Kerjasama
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Pokok Investasi" value={formatRupiah(totalPrincipal)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Imbal Hasil Terealisasi" value={formatRupiah(totalReturn)} tone="positive" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Portofolio Aktif" value={`${state.investments.length} Instrumen`} />
        </div>
      </div>

      <DataTable
        data={state.investments}
        keyExtractor={(i) => i.id}
        searchPlaceholder="Cari nama investasi atau mitra kerjasama..."
        searchFields={(i) => `${i.code} ${i.name} ${i.partnerName} ${i.type}`}
        columns={[
          { key: 'code', header: 'Kode', render: (i) => <span className="font-mono-tabular text-xs fw-semibold">{i.code}</span> },
          {
            key: 'name',
            header: 'Instrumen & Mitra',
            render: (i) => (
              <div>
                <div className="fw-medium">{i.name}</div>
                <div className="text-xs text-slate-500">{i.type} · {i.partnerName}</div>
              </div>
            ),
          },
          { key: 'mat', header: 'Jatuh Tempo', render: (i) => <span className="text-xs">{formatDateID(i.maturityDate)}</span> },
          { key: 'prin', header: 'Nilai Pokok', align: 'right', render: (i) => formatRupiah(i.principalAmount) },
          { key: 'rate', header: 'Target Yield', align: 'right', render: (i) => formatPercentID(i.expectedYieldPercent, 1) },
          { key: 'ret', header: 'Hasil Diterima', align: 'right', render: (i) => <span className="text-emerald-700 fw-semibold">{formatRupiah(i.realizedReturn)}</span> },
          {
            key: 'act',
            header: 'Aksi',
            align: 'right',
            render: (i) => (
              <Button size="sm" variant="outline" icon={<TrendingUp size={14} />} onClick={() => setYieldModal(i.id)}>
                Catat Bagi Hasil
              </Button>
            ),
          },
        ]}
      />

      <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Tambah Portofolio Investasi / Kerjasama">
        <form onSubmit={handleAdd}>
          <div className="row g-2">
            <div className="col-5">
              <TextField label="Kode" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
            </div>
            <div className="col-7">
              <SelectField
                label="Jenis Investasi"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as any })}
                options={[
                  { value: 'Deposito Bank', label: 'Deposito Bank' },
                  { value: 'SBN / Obligasi', label: 'SBN / Obligasi' },
                  { value: 'Kerjasama Usaha Anggota', label: 'Kerjasama Usaha Anggota' },
                  { value: 'Penyertaan Modal', label: 'Penyertaan Modal' },
                ]}
              />
            </div>
          </div>
          <TextField label="Nama Program / Instrumen" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <TextField label="Mitra / Lembaga" value={form.partnerName} onChange={(e) => setForm({ ...form, partnerName: e.target.value })} required />
          <div className="row g-2">
            <div className="col-6">
              <DateField label="Tanggal Mulai" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="col-6">
              <DateField label="Jatuh Tempo" value={form.maturityDate} onChange={(e) => setForm({ ...form, maturityDate: e.target.value })} />
            </div>
          </div>
          <div className="row g-2">
            <div className="col-7">
              <CurrencyField label="Pokok Penempatan" value={form.principalAmount} onChange={(v) => setForm({ ...form, principalAmount: v })} required />
            </div>
            <div className="col-5">
              <NumberField
                label="Target Imbal Hasil (%)"
                allowDecimal
                suffix="%"
                value={form.expectedYieldPercent}
                onChange={(v) => setForm({ ...form, expectedYieldPercent: v })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setAddModal(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan Investasi</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(yieldModal)} onClose={() => setYieldModal(null)} title="Catat Penerimaan Imbal Hasil">
        <form onSubmit={handleRecordYield}>
          <CurrencyField label="Nominal Bagi Hasil / Bunga" value={yieldAmount} onChange={setYieldAmount} required />
          <SelectField
            label="Masuk ke Rekening"
            value={cashAccountId}
            onChange={(e) => setCashAccountId(e.target.value)}
            options={state.cashAccounts.map((c) => ({ value: c.id, label: c.name }))}
          />
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setYieldModal(null)}>Batal</Button>
            <Button type="submit" variant="primary">Posting ke Kas & Pendapatan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
