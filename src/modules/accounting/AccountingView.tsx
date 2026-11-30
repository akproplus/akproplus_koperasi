import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
import { computeFinancialStatements, validateJournalBalance } from '../../shared/services/accountingEngine';
import { AccountType } from '../../shared/types/erp';

export const AccountingView: React.FC = () => {
  const { state, postManualJournal, addCoaAccount, notify } = useErp();
  const [tab, setTab] = useState<'journals' | 'coa' | 'shu' | 'neraca'>('journals');
  const [journalModal, setJournalModal] = useState(false);
  const [coaModal, setCoaModal] = useState(false);

  const [jForm, setJForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    referenceNo: '',
    description: '',
    lines: [
      { accountCode: '6102', debit: 0, credit: 0 },
      { accountCode: '1101', debit: 0, credit: 0 },
    ],
  });

  const [coaForm, setCoaForm] = useState({
    code: '',
    name: '',
    type: 'Beban' as AccountType,
    normalBalance: 'Debit' as 'Debit' | 'Kredit',
  });

  const summary = computeFinancialStatements(state.coa);
  const validation = validateJournalBalance(jForm.lines);

  const handlePostJournal = (e: React.FormEvent) => {
    e.preventDefault();
    const mapped = jForm.lines.map((l) => {
      const acct = state.coa.find((c) => c.code === l.accountCode);
      return {
        accountCode: l.accountCode,
        accountName: acct?.name || l.accountCode,
        debit: l.debit,
        credit: l.credit,
      };
    });
    const res = postManualJournal({
      date: jForm.date,
      referenceNo: jForm.referenceNo,
      description: jForm.description || 'Jurnal Penyesuaian Manual',
      lines: mapped,
    });
    if (!res.ok) {
      notify('error', 'Jurnal Tidak Valid', res.error);
      return;
    }
    setJournalModal(false);
    setJForm({
      date: new Date().toISOString().slice(0, 10),
      referenceNo: '',
      description: '',
      lines: [
        { accountCode: '6102', debit: 0, credit: 0 },
        { accountCode: '1101', debit: 0, credit: 0 },
      ],
    });
  };

  const handleAddCoa = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addCoaAccount({
      ...coaForm,
      balance: 0,
    });
    if (!res.ok) {
      notify('error', 'Gagal Menambah Akun', res.error);
      return;
    }
    setCoaModal(false);
    setCoaForm({ code: '', name: '', type: 'Beban', normalBalance: 'Debit' });
  };

  return (
    <div>
      <PageHeader
        moduleCode="03 · accounting"
        title="Akuntansi, Accounting Engine & Laporan Keuangan"
        description="Bagan Akun (COA), jurnal otomatis lintas modul, jurnal umum manual, serta Laporan Laba Rugi (SHU) dan Neraca real-time."
        actions={
          <div className="d-flex gap-2">
            <Button variant="outline" size="sm" icon={<Plus size={15} />} onClick={() => setCoaModal(true)}>
              Akun COA Baru
            </Button>
            <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setJournalModal(true)}>
              Buat Jurnal Manual
            </Button>
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard label="Total Aset" value={formatRupiah(summary.totalAssets)} />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard label="Total Kewajiban" value={formatRupiah(summary.totalLiabilities)} />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="SHU Berjalan"
            value={formatRupiah(summary.netShu)}
            tone={summary.netShu >= 0 ? 'positive' : 'danger'}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Validasi Neraca"
            value={summary.isBalanceSheetBalanced ? 'Seimbang' : 'Selisih'}
            detail="Aset = Kewajiban + Ekuitas + SHU"
            tone={summary.isBalanceSheetBalanced ? 'positive' : 'danger'}
          />
        </div>
      </div>

      <div className="d-inline-flex p-1 bg-slate-100 rounded-lg gap-1 mb-3">
        {[
          { id: 'journals', label: `Jurnal Umum (${state.journals.length})` },
          { id: 'coa', label: `Bagan Akun / COA (${state.coa.length})` },
          { id: 'shu', label: 'Perhitungan SHU (Laba Rugi)' },
          { id: 'neraca', label: 'Neraca (Balance Sheet)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`px-3 py-1.5 text-xs fw-semibold rounded-md border-0 whitespace-nowrap ${
              tab === t.id ? 'bg-white text-emerald-800 shadow-xs' : 'bg-transparent text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'journals' && (
        <div className="d-flex flex-column gap-3">
          {state.journals.map((j) => {
            const total = j.lines.reduce((s, l) => s + l.debit, 0);
            return (
              <div key={j.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-bottom border-slate-200 d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <span className="font-mono-tabular text-xs fw-bold text-emerald-800">{j.entryNo}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-xs text-slate-600">{formatDateID(j.date)}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-xs fw-medium text-slate-700">Sumber: {j.sourceModule}</span>
                  </div>
                  <div className="text-xs fw-semibold font-mono-tabular text-slate-900">
                    Total: {formatRupiah(total)}
                  </div>
                </div>
                <div className="px-4 py-2 text-sm fw-medium text-slate-800 border-bottom border-slate-100">
                  {j.description} <span className="text-xs text-slate-400">({j.referenceNo})</span>
                </div>
                <table className="table table-sm mb-0">
                  <thead>
                    <tr>
                      <th className="px-4 py-2">Kode</th>
                      <th className="px-3 py-2">Nama Akun</th>
                      <th className="px-3 py-2 text-end">Debit</th>
                      <th className="px-4 py-2 text-end">Kredit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {j.lines.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2 font-mono-tabular text-xs">{l.accountCode}</td>
                        <td className="px-3 py-2">{l.accountName}</td>
                        <td className="px-3 py-2 text-end font-mono-tabular">
                          {l.debit > 0 ? formatRupiah(l.debit) : '-'}
                        </td>
                        <td className="px-4 py-2 text-end font-mono-tabular">
                          {l.credit > 0 ? formatRupiah(l.credit) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'coa' && (
        <DataTable
          data={state.coa}
          keyExtractor={(c) => c.code}
          searchPlaceholder="Cari kode atau nama akun COA..."
          searchFields={(c) => `${c.code} ${c.name} ${c.type}`}
          pageSize={15}
          columns={[
            { key: 'code', header: 'Kode Akun', render: (c) => <span className="font-mono-tabular fw-semibold">{c.code}</span> },
            { key: 'name', header: 'Nama Akun', render: (c) => c.name },
            { key: 'type', header: 'Kelompok', render: (c) => <span className="text-xs text-slate-600">{c.type}</span> },
            { key: 'normal', header: 'Saldo Normal', render: (c) => <span className="text-xs">{c.normalBalance}</span> },
            { key: 'balance', header: 'Saldo Berjalan', align: 'right', render: (c) => formatRupiah(c.balance) },
          ]}
        />
      )}

      {tab === 'shu' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <h2 className="fs-6 fw-bold text-slate-900 mb-3">Laporan Perhitungan Sisa Hasil Usaha (SHU)</h2>
          <table className="table align-middle mb-0">
            <tbody>
              <tr className="table-light">
                <th colSpan={2}>Pendapatan Usaha Koperasi</th>
              </tr>
              {state.coa
                .filter((c) => c.type === 'Pendapatan')
                .map((c) => (
                  <tr key={c.code}>
                    <td>{c.code} · {c.name}</td>
                    <td className="text-end font-mono-tabular">{formatRupiah(c.balance)}</td>
                  </tr>
                ))}
              <tr>
                <td className="fw-semibold">Total Pendapatan</td>
                <td className="text-end fw-bold font-mono-tabular">{formatRupiah(summary.totalRevenue)}</td>
              </tr>
              <tr className="table-light">
                <th colSpan={2}>Harga Pokok Penjualan (HPP)</th>
              </tr>
              {state.coa
                .filter((c) => c.type === 'HPP')
                .map((c) => (
                  <tr key={c.code}>
                    <td>{c.code} · {c.name}</td>
                    <td className="text-end font-mono-tabular">({formatRupiah(c.balance)})</td>
                  </tr>
                ))}
              <tr>
                <td className="fw-semibold">SHU Kotor (Laba Kotor)</td>
                <td className="text-end fw-bold font-mono-tabular">{formatRupiah(summary.grossProfit)}</td>
              </tr>
              <tr className="table-light">
                <th colSpan={2}>Beban Operasional & Umum</th>
              </tr>
              {state.coa
                .filter((c) => c.type === 'Beban')
                .map((c) => (
                  <tr key={c.code}>
                    <td>{c.code} · {c.name}</td>
                    <td className="text-end font-mono-tabular">({formatRupiah(c.balance)})</td>
                  </tr>
                ))}
              <tr className="bg-emerald-50">
                <td className="fw-bold text-emerald-900">Sisa Hasil Usaha (SHU) Bersih</td>
                <td className="text-end fw-bold font-mono-tabular text-emerald-800 fs-6">
                  {formatRupiah(summary.netShu)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {tab === 'neraca' && (
        <div className="row g-4">
          <div className="col-12 col-lg-6">
            <div className="bg-white border border-slate-200 rounded-xl p-4 h-100">
              <h2 className="fs-6 fw-bold text-slate-900 mb-3">Aset (Aktiva)</h2>
              <table className="table table-sm mb-0">
                <tbody>
                  {state.coa
                    .filter((c) => c.type === 'Aset')
                    .map((c) => (
                      <tr key={c.code}>
                        <td>{c.code} · {c.name}</td>
                        <td className="text-end font-mono-tabular">{formatRupiah(c.balance)}</td>
                      </tr>
                    ))}
                  <tr className="bg-emerald-50">
                    <td className="fw-bold text-emerald-900">Total Aset</td>
                    <td className="text-end fw-bold font-mono-tabular text-emerald-800">
                      {formatRupiah(summary.totalAssets)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="col-12 col-lg-6">
            <div className="bg-white border border-slate-200 rounded-xl p-4 h-100">
              <h2 className="fs-6 fw-bold text-slate-900 mb-3">Kewajiban & Ekuitas</h2>
              <table className="table table-sm mb-0">
                <tbody>
                  <tr className="table-light">
                    <th colSpan={2}>Kewajiban</th>
                  </tr>
                  {state.coa
                    .filter((c) => c.type === 'Kewajiban')
                    .map((c) => (
                      <tr key={c.code}>
                        <td>{c.code} · {c.name}</td>
                        <td className="text-end font-mono-tabular">{formatRupiah(c.balance)}</td>
                      </tr>
                    ))}
                  <tr className="table-light">
                    <th colSpan={2}>Ekuitas & Simpanan Anggota</th>
                  </tr>
                  {state.coa
                    .filter((c) => c.type === 'Ekuitas')
                    .map((c) => (
                      <tr key={c.code}>
                        <td>{c.code} · {c.name}</td>
                        <td className="text-end font-mono-tabular">{formatRupiah(c.balance)}</td>
                      </tr>
                    ))}
                  <tr>
                    <td>SHU Tahun Berjalan</td>
                    <td className="text-end font-mono-tabular">{formatRupiah(summary.netShu)}</td>
                  </tr>
                  <tr className="bg-emerald-50">
                    <td className="fw-bold text-emerald-900">Total Kewajiban & Ekuitas</td>
                    <td className="text-end fw-bold font-mono-tabular text-emerald-800">
                      {formatRupiah(summary.totalLiabilities + summary.totalEquityWithShu)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={journalModal}
        onClose={() => setJournalModal(false)}
        title="Posting Jurnal Umum Manual"
        size="lg"
      >
        <form onSubmit={handlePostJournal}>
          <div className="row g-2">
            <div className="col-md-4">
              <DateField
                label="Tanggal"
                value={jForm.date}
                onChange={(e) => setJForm({ ...jForm, date: e.target.value })}
                required
              />
            </div>
            <div className="col-md-4">
              <TextField
                label="No. Referensi"
                value={jForm.referenceNo}
                onChange={(e) => setJForm({ ...jForm, referenceNo: e.target.value })}
                placeholder="Mis. MEMO-01"
              />
            </div>
            <div className="col-md-4">
              <TextField
                label="Keterangan"
                value={jForm.description}
                onChange={(e) => setJForm({ ...jForm, description: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3 mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="text-xs fw-semibold text-slate-700">Baris Jurnal (Debit = Kredit)</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setJForm({
                    ...jForm,
                    lines: [...jForm.lines, { accountCode: '1101', debit: 0, credit: 0 }],
                  })
                }
              >
                + Baris
              </Button>
            </div>
            {jForm.lines.map((line, idx) => (
              <div key={idx} className="row g-2 align-items-end mb-2">
                <div className="col-md-5">
                  <SelectField
                    label={idx === 0 ? 'Akun COA' : ''}
                    className="mb-0"
                    value={line.accountCode}
                    onChange={(e) => {
                      const next = [...jForm.lines];
                      next[idx] = { ...next[idx], accountCode: e.target.value };
                      setJForm({ ...jForm, lines: next });
                    }}
                    options={state.coa.map((c) => ({ value: c.code, label: `${c.code} - ${c.name}` }))}
                  />
                </div>
                <div className="col-md-3">
                  <CurrencyField
                    label={idx === 0 ? 'Debit' : ''}
                    compact
                    value={line.debit}
                    onChange={(v) => {
                      const next = [...jForm.lines];
                      next[idx] = { ...next[idx], debit: v };
                      setJForm({ ...jForm, lines: next });
                    }}
                  />
                </div>
                <div className="col-md-3">
                  <CurrencyField
                    label={idx === 0 ? 'Kredit' : ''}
                    compact
                    value={line.credit}
                    onChange={(v) => {
                      const next = [...jForm.lines];
                      next[idx] = { ...next[idx], credit: v };
                      setJForm({ ...jForm, lines: next });
                    }}
                  />
                </div>
                <div className="col-md-1 text-end">
                  {jForm.lines.length > 2 && (
                    <button
                      type="button"
                      aria-label="Hapus baris"
                      onClick={() =>
                        setJForm({
                          ...jForm,
                          lines: jForm.lines.filter((_, i) => i !== idx),
                        })
                      }
                      className="btn btn-sm btn-link text-danger p-1"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div className="d-flex justify-content-between pt-2 border-top border-slate-200 text-xs">
              <span className={validation.valid ? 'text-emerald-700 fw-semibold' : 'text-red-600 fw-semibold'}>
                {validation.valid ? 'Jurnal Seimbang' : validation.error}
              </span>
              <span className="font-mono-tabular">
                Debit: {formatRupiah(validation.totalDebit)} | Kredit: {formatRupiah(validation.totalCredit)}
              </span>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setJournalModal(false)}>Batal</Button>
            <Button type="submit" variant="primary" disabled={!validation.valid}>Posting Jurnal</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={coaModal} onClose={() => setCoaModal(false)} title="Tambah Akun Bagan Akun (COA)">
        <form onSubmit={handleAddCoa}>
          <TextField label="Kode Akun" value={coaForm.code} onChange={(e) => setCoaForm({ ...coaForm, code: e.target.value })} placeholder="Mis. 6109" required />
          <TextField label="Nama Akun" value={coaForm.name} onChange={(e) => setCoaForm({ ...coaForm, name: e.target.value })} required />
          <SelectField
            label="Kelompok Akun"
            value={coaForm.type}
            onChange={(e) => {
              const type = e.target.value as AccountType;
              const normal = type === 'Aset' || type === 'HPP' || type === 'Beban' ? 'Debit' : 'Kredit';
              setCoaForm({ ...coaForm, type, normalBalance: normal });
            }}
            options={[
              { value: 'Aset', label: 'Aset' },
              { value: 'Kewajiban', label: 'Kewajiban' },
              { value: 'Ekuitas', label: 'Ekuitas' },
              { value: 'Pendapatan', label: 'Pendapatan' },
              { value: 'HPP', label: 'HPP' },
              { value: 'Beban', label: 'Beban' },
            ]}
          />
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setCoaModal(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan Akun</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
