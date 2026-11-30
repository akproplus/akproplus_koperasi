import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Button,
  CurrencyField,
  DataTable,
  Modal,
  PageHeader,
  SelectField,
  StatCard,
  TextField,
  formatPercentID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const BudgetingView: React.FC = () => {
  const { state, addBudgetAllocation } = useErp();
  const [modalOpen, setModalOpen] = useState(false);

  const expenseCoas = state.coa.filter((c) => c.type === 'Beban');
  const [form, setForm] = useState({
    fiscalYear: '2026',
    branchId: state.branches[0]?.id || 'BR-01',
    coaCode: expenseCoas[0]?.code || '6101',
    annualBudget: 50000000,
  });

  // Sync realization dynamically from COA balances where applicable
  const enriched = state.budgets.map((b) => {
    const coaMatch = state.coa.find((c) => c.code === b.coaCode);
    const liveRealized = Math.max(b.realizedAmount, coaMatch?.balance || 0);
    const pct = b.annualBudget > 0 ? (liveRealized / b.annualBudget) * 100 : 0;
    return { ...b, liveRealized, pct };
  });

  const totalBudget = enriched.reduce((s, b) => s + b.annualBudget, 0);
  const totalRealized = enriched.reduce((s, b) => s + b.liveRealized, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const branch = state.branches.find((b) => b.id === form.branchId);
    const coa = state.coa.find((c) => c.code === form.coaCode);
    addBudgetAllocation({
      fiscalYear: form.fiscalYear,
      branchId: form.branchId,
      branchName: branch?.name || form.branchId,
      coaCode: form.coaCode,
      coaName: coa?.name || form.coaCode,
      annualBudget: form.annualBudget,
    });
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="14 · budgeting"
        title="Anggaran & Biaya (RAPBK)"
        description="Perencanaan Anggaran Pendapatan dan Belanja Koperasi per unit usaha dan akun beban, lengkap dengan realisasi otomatis dari akuntansi."
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Tambah Pos Anggaran
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Plafon RAPBK 2026" value={formatRupiah(totalBudget)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Realisasi Terpakai" value={formatRupiah(totalRealized)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="Sisa Plafon Anggaran"
            value={formatRupiah(totalBudget - totalRealized)}
            tone={totalBudget - totalRealized >= 0 ? 'positive' : 'danger'}
          />
        </div>
      </div>

      <DataTable
        data={enriched}
        keyExtractor={(b) => b.id}
        searchPlaceholder="Cari akun beban atau unit usaha..."
        searchFields={(b) => `${b.coaCode} ${b.coaName} ${b.branchName}`}
        columns={[
          { key: 'unit', header: 'Unit Usaha', render: (b) => <span className="fw-medium">{b.branchName}</span> },
          {
            key: 'coa',
            header: 'Akun Beban',
            render: (b) => (
              <span>
                <span className="font-mono-tabular text-xs fw-semibold">{b.coaCode}</span> · {b.coaName}
              </span>
            ),
          },
          { key: 'budget', header: 'Plafon Tahunan', align: 'right', render: (b) => formatRupiah(b.annualBudget) },
          { key: 'real', header: 'Realisasi', align: 'right', render: (b) => formatRupiah(b.liveRealized) },
          {
            key: 'pct',
            header: 'Serapan',
            align: 'right',
            render: (b) => (
              <span className={b.pct > 95 ? 'text-red-700 fw-bold' : 'text-emerald-700 fw-semibold'}>
                {formatPercentID(b.pct, 1)}
              </span>
            ),
          },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Tetapkan Pos Anggaran RAPBK">
        <form onSubmit={handleSubmit}>
          <TextField label="Tahun Buku" value={form.fiscalYear} onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })} required />
          <SelectField
            label="Unit Usaha"
            value={form.branchId}
            onChange={(e) => setForm({ ...form, branchId: e.target.value })}
            options={state.branches.map((b) => ({ value: b.id, label: b.name }))}
          />
          <SelectField
            label="Akun Beban (COA)"
            value={form.coaCode}
            onChange={(e) => setForm({ ...form, coaCode: e.target.value })}
            options={expenseCoas.map((c) => ({ value: c.code, label: `${c.code} - ${c.name}` }))}
          />
          <CurrencyField
            label="Plafon Anggaran Tahunan"
            value={form.annualBudget}
            onChange={(v) => setForm({ ...form, annualBudget: v })}
            required
          />
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan Anggaran</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
