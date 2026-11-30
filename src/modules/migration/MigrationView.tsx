import React, { useState } from 'react';
import { Plus, Trash2, UploadCloud } from 'lucide-react';
import {
  Button,
  CurrencyField,
  Modal,
  PageHeader,
  SelectField,
  StatCard,
  TextField,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';
import { validateJournalBalance } from '../../shared/services/accountingEngine';

export const MigrationView: React.FC = () => {
  const {
    state,
    upsertOpeningBalanceRow,
    deleteOpeningBalanceRow,
    postOpeningBalanceMigration,
    notify,
  } = useErp();

  const [addOpen, setAddOpen] = useState(false);
  const [newRow, setNewRow] = useState({
    coaCode: state.coa[0]?.code || '1101',
    debit: 0,
    credit: 0,
    note: '',
  });

  const validation = validateJournalBalance(state.openingBalances);

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    const acct = state.coa.find((c) => c.code === newRow.coaCode);
    upsertOpeningBalanceRow({
      coaCode: newRow.coaCode,
      coaName: acct?.name || newRow.coaCode,
      debit: newRow.debit,
      credit: newRow.credit,
      note: newRow.note || 'Saldo awal cut-off',
    });
    setAddOpen(false);
    setNewRow({ coaCode: state.coa[0]?.code || '1101', debit: 0, credit: 0, note: '' });
  };

  const handlePostMigration = () => {
    const res = postOpeningBalanceMigration();
    if (!res.ok) {
      notify('error', 'Saldo Awal Belum Seimbang', res.error);
    }
  };

  return (
    <div>
      <PageHeader
        moduleCode="17 · migration"
        title="Modul Khusus Migrasi & Opening Balance"
        description="Input dan validasi Saldo Awal Neraca (Debit = Kredit) sebelum cut-over sistem, siap dihubungkan dengan skrip migrasi database."
        actions={
          <div className="d-flex gap-2">
            <Button variant="outline" size="sm" icon={<Plus size={15} />} onClick={() => setAddOpen(true)}>
              Tambah Baris Saldo Awal
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<UploadCloud size={15} />}
              disabled={!validation.valid || state.migrationPosted}
              onClick={handlePostMigration}
            >
              {state.migrationPosted ? 'Sudah Diposting' : 'Posting Opening Balance'}
            </Button>
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Debit Saldo Awal" value={formatRupiah(validation.totalDebit)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Total Kredit Saldo Awal" value={formatRupiah(validation.totalCredit)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="Status Keseimbangan"
            value={validation.valid ? 'Seimbang (Balance)' : `Selisih ${formatRupiah(validation.difference)}`}
            detail={state.migrationPosted ? 'Status: Sudah masuk ke Jurnal Umum' : 'Status: Draft Siap Posting'}
            tone={validation.valid ? 'positive' : 'danger'}
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th className="px-3 py-2.5">Akun COA</th>
                <th className="px-3 py-2.5">Catatan</th>
                <th className="px-3 py-2.5" style={{ width: 200 }}>Debit</th>
                <th className="px-3 py-2.5" style={{ width: 200 }}>Kredit</th>
                <th className="px-3 py-2.5 text-end">Hapus</th>
              </tr>
            </thead>
            <tbody>
              {state.openingBalances.map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-2">
                    <span className="font-mono-tabular text-xs fw-semibold">{row.coaCode}</span> · {row.coaName}
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-600">{row.note}</td>
                  <td className="px-3 py-2">
                    <CurrencyField
                      label=""
                      ariaLabel={`Debit ${row.coaName}`}
                      compact
                      disabled={state.migrationPosted}
                      value={row.debit}
                      onChange={(v) => upsertOpeningBalanceRow({ ...row, debit: v })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <CurrencyField
                      label=""
                      ariaLabel={`Kredit ${row.coaName}`}
                      compact
                      disabled={state.migrationPosted}
                      value={row.credit}
                      onChange={(v) => upsertOpeningBalanceRow({ ...row, credit: v })}
                    />
                  </td>
                  <td className="px-3 py-2 text-end">
                    <button
                      type="button"
                      disabled={state.migrationPosted}
                      aria-label={`Hapus baris ${row.coaName}`}
                      onClick={() => deleteOpeningBalanceRow(row.id)}
                      className="btn btn-sm btn-link text-danger p-1"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Tambah Akun Saldo Awal">
        <form onSubmit={handleAddRow}>
          <SelectField
            label="Akun COA"
            value={newRow.coaCode}
            onChange={(e) => setNewRow({ ...newRow, coaCode: e.target.value })}
            options={state.coa.map((c) => ({ value: c.code, label: `${c.code} - ${c.name}` }))}
          />
          <div className="row g-2">
            <div className="col-6">
              <CurrencyField label="Saldo Debit" value={newRow.debit} onChange={(v) => setNewRow({ ...newRow, debit: v })} />
            </div>
            <div className="col-6">
              <CurrencyField label="Saldo Kredit" value={newRow.credit} onChange={(v) => setNewRow({ ...newRow, credit: v })} />
            </div>
          </div>
          <TextField label="Catatan Migrasi" value={newRow.note} onChange={(e) => setNewRow({ ...newRow, note: e.target.value })} />
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary">Tambahkan Baris</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
