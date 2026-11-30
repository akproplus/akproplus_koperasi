import React, { useState } from 'react';
import { Plus, CheckSquare } from 'lucide-react';
import {
  Button,
  CurrencyField,
  DataTable,
  DateField,
  Modal,
  PageHeader,
  SelectField,
  StatCard,
  TextField,
  formatDateID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const CashBankView: React.FC = () => {
  const { state, createCashTransaction, toggleReconcileCashTx, notify } = useErp();
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'Kas Masuk' as 'Kas Masuk' | 'Kas Keluar' | 'Transfer',
    accountId: state.cashAccounts[0]?.id || 'CB-01',
    targetAccountId: state.cashAccounts[1]?.id || 'CB-02',
    counterparty: '',
    contraCoaCode: '3102',
    amount: 0,
    description: '',
  });

  const totalBalance = state.cashAccounts.reduce((s, a) => s + a.balance, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createCashTransaction({
      ...form,
      targetAccountId: form.type === 'Transfer' ? form.targetAccountId : undefined,
    });
    if (!res.ok) {
      notify('error', 'Transaksi Ditolak', res.error);
      return;
    }
    setModalOpen(false);
    setForm({
      ...form,
      counterparty: '',
      amount: 0,
      description: '',
    });
  };

  return (
    <div>
      <PageHeader
        moduleCode="04 · cash_bank"
        title="Kas & Bank"
        description="Pengelolaan rekening kas tunai, giro bank koperasi, kas masuk/keluar, transfer antar rekening, dan rekonsiliasi."
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setModalOpen(true)}>
            Catat Transaksi Kas/Bank
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-3">
          <StatCard label="Total Likuiditas Kas & Bank" value={formatRupiah(totalBalance)} tone="positive" />
        </div>
        {state.cashAccounts.map((acc) => (
          <div key={acc.id} className="col-12 col-md-3">
            <StatCard
              label={acc.name}
              value={formatRupiah(acc.balance)}
              detail={`${acc.bankName} · ${acc.accountNumber}`}
            />
          </div>
        ))}
      </div>

      <DataTable
        data={state.cashTransactions}
        keyExtractor={(t) => t.id}
        searchPlaceholder="Cari nomor transaksi, pihak, atau keterangan..."
        searchFields={(t) => `${t.txNo} ${t.counterparty} ${t.description} ${t.type}`}
        filterTabs={[
          { id: 'all', label: 'Semua' },
          { id: 'in', label: 'Kas Masuk', predicate: (t) => t.type === 'Kas Masuk' },
          { id: 'out', label: 'Kas Keluar', predicate: (t) => t.type === 'Kas Keluar' },
          { id: 'trf', label: 'Transfer', predicate: (t) => t.type === 'Transfer' },
        ]}
        columns={[
          {
            key: 'txNo',
            header: 'No. Transaksi',
            render: (t) => (
              <div>
                <div className="font-mono-tabular fw-semibold text-xs">{t.txNo}</div>
                <div className="text-xs text-slate-500">{formatDateID(t.date)}</div>
              </div>
            ),
          },
          {
            key: 'type',
            header: 'Jenis',
            render: (t) => (
              <span
                className={`text-xs fw-semibold ${
                  t.type === 'Kas Masuk' ? 'text-emerald-700' : t.type === 'Kas Keluar' ? 'text-red-700' : 'text-slate-700'
                }`}
              >
                {t.type}
              </span>
            ),
          },
          {
            key: 'acct',
            header: 'Rekening',
            render: (t) => state.cashAccounts.find((a) => a.id === t.accountId)?.name || t.accountId,
          },
          {
            key: 'desc',
            header: 'Pihak & Keterangan',
            render: (t) => (
              <div>
                <div className="fw-medium text-slate-900">{t.counterparty}</div>
                <div className="text-xs text-slate-500">{t.description}</div>
              </div>
            ),
          },
          {
            key: 'amount',
            header: 'Nominal',
            align: 'right',
            render: (t) => (
              <span className={t.type === 'Kas Masuk' ? 'text-emerald-700 fw-semibold' : 'text-slate-900 fw-semibold'}>
                {formatRupiah(t.amount)}
              </span>
            ),
          },
          {
            key: 'rec',
            header: 'Rekonsiliasi',
            align: 'center',
            render: (t) => (
              <button
                type="button"
                onClick={() => toggleReconcileCashTx(t.id)}
                className={`btn btn-sm py-1 px-2 text-xs d-inline-flex align-items-center gap-1 ${
                  t.reconciled ? 'btn-akpro-outline text-emerald-700' : 'btn-akpro-secondary'
                }`}
              >
                <CheckSquare size={13} />
                <span>{t.reconciled ? 'Cocok' : 'Tandai'}</span>
              </button>
            ),
          },
        ]}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Catat Transaksi Kas & Bank">
        <form onSubmit={handleSubmit}>
          <div className="row g-2">
            <div className="col-6">
              <DateField label="Tanggal" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div className="col-6">
              <SelectField
                label="Jenis Transaksi"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as any })}
                options={[
                  { value: 'Kas Masuk', label: 'Kas Masuk' },
                  { value: 'Kas Keluar', label: 'Kas Keluar' },
                  { value: 'Transfer', label: 'Transfer Antar Rekening' },
                ]}
              />
            </div>
          </div>

          <SelectField
            label={form.type === 'Transfer' ? 'Dari Rekening' : 'Rekening Kas / Bank'}
            value={form.accountId}
            onChange={(e) => setForm({ ...form, accountId: e.target.value })}
            options={state.cashAccounts.map((a) => ({ value: a.id, label: `${a.name} (${formatRupiah(a.balance)})` }))}
          />

          {form.type === 'Transfer' ? (
            <SelectField
              label="Ke Rekening Tujuan"
              value={form.targetAccountId}
              onChange={(e) => setForm({ ...form, targetAccountId: e.target.value })}
              options={state.cashAccounts
                .filter((a) => a.id !== form.accountId)
                .map((a) => ({ value: a.id, label: `${a.name} (${formatRupiah(a.balance)})` }))}
            />
          ) : (
            <SelectField
              label="Akun Lawan (COA)"
              value={form.contraCoaCode}
              onChange={(e) => setForm({ ...form, contraCoaCode: e.target.value })}
              options={state.coa.map((c) => ({ value: c.code, label: `${c.code} - ${c.name}` }))}
            />
          )}

          <TextField
            label="Pihak Terkait"
            value={form.counterparty}
            onChange={(e) => setForm({ ...form, counterparty: e.target.value })}
            placeholder="Mis. Setoran Anggota / PLN / Pembayaran Vendor"
            required
          />
          <CurrencyField
            label="Nominal"
            value={form.amount}
            onChange={(v) => setForm({ ...form, amount: v })}
            required
          />
          <TextField
            label="Keterangan"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan & Posting Jurnal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
