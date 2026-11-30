import React, { useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import {
  Button,
  CurrencyField,
  DataTable,
  Modal,
  PageHeader,
  SelectField,
  StatCard,
  TextField,
  formatDateID,
  formatRupiah,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const HrmView: React.FC = () => {
  const { state, addEmployee, runPayroll, notify } = useErp();
  const [empModal, setEmpModal] = useState(false);
  const [payModal, setPayModal] = useState(false);

  const [empForm, setEmpForm] = useState({
    nip: `KMS-2026-00${state.employees.length + 1}`,
    name: '',
    position: '',
    department: 'Operasional',
    status: 'Tetap' as 'Tetap' | 'Kontrak' | 'Pengurus',
    baseSalary: 4500000,
    allowance: 500000,
    bpjsDeduction: 150000,
    ptkpStatus: 'TK/0' as 'TK/0' | 'K/0' | 'K/1' | 'K/2',
    bankAccount: '',
  });

  const [payForm, setPayForm] = useState({
    period: 'November 2026',
    cashAccountId: state.cashAccounts[1]?.id || state.cashAccounts[0]?.id || '',
  });

  const monthlyGross = state.employees.reduce((s, e) => s + e.baseSalary + e.allowance, 0);

  const handleAddEmp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empForm.name.trim()) return;
    addEmployee(empForm);
    setEmpModal(false);
    setEmpForm({ ...empForm, name: '', position: '', bankAccount: '' });
  };

  const handlePayroll = (e: React.FormEvent) => {
    e.preventDefault();
    const res = runPayroll(payForm.period, payForm.cashAccountId);
    if (!res.ok) {
      notify('error', 'Payroll Gagal', res.error);
      return;
    }
    setPayModal(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="11 · hrm"
        title="Manajemen SDM & Penggajian"
        description="Database karyawan & pengurus koperasi, perhitungan gaji bruto, potongan BPJS & PPh 21, serta posting payroll ke Bank & Pajak."
        actions={
          <div className="d-flex gap-2">
            <Button variant="outline" size="sm" icon={<Wallet size={15} />} onClick={() => setPayModal(true)}>
              Proses Payroll Bulanan
            </Button>
            <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setEmpModal(true)}>
              Tambah SDM
            </Button>
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total SDM Aktif" value={`${state.employees.length} Orang`} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Estimasi Beban Gaji Bruto / Bulan" value={formatRupiah(monthlyGross)} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard label="Riwayat Payroll Diposting" value={`${state.payrollRuns.length} Periode`} tone="positive" />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-7">
          <DataTable
            data={state.employees}
            keyExtractor={(e) => e.id}
            searchPlaceholder="Cari NIP atau nama karyawan..."
            searchFields={(e) => `${e.nip} ${e.name} ${e.position} ${e.department}`}
            columns={[
              { key: 'nip', header: 'NIP', render: (e) => <span className="font-mono-tabular text-xs fw-semibold">{e.nip}</span> },
              {
                key: 'name',
                header: 'Nama & Jabatan',
                render: (e) => (
                  <div>
                    <div className="fw-medium">{e.name}</div>
                    <div className="text-xs text-slate-500">{e.position} · {e.department}</div>
                  </div>
                ),
              },
              { key: 'gross', header: 'Bruto', align: 'right', render: (e) => formatRupiah(e.baseSalary + e.allowance) },
              { key: 'bpjs', header: 'BPJS', align: 'right', render: (e) => formatRupiah(e.bpjsDeduction) },
            ]}
          />
        </div>

        <div className="col-12 col-lg-5">
          <DataTable
            data={state.payrollRuns}
            keyExtractor={(p) => p.id}
            columns={[
              {
                key: 'period',
                header: 'Periode Payroll',
                render: (p) => (
                  <div>
                    <div className="fw-semibold text-xs">{p.period}</div>
                    <div className="text-xs text-slate-500">{formatDateID(p.runDate)} · {p.employeeCount} SDM</div>
                  </div>
                ),
              },
              { key: 'pph', header: 'PPh 21', align: 'right', render: (p) => formatRupiah(p.totalPph21) },
              { key: 'net', header: 'Gaji Neto', align: 'right', render: (p) => <span className="fw-bold text-emerald-700">{formatRupiah(p.totalNet)}</span> },
            ]}
          />
        </div>
      </div>

      <Modal isOpen={empModal} onClose={() => setEmpModal(false)} title="Tambah Karyawan / Pengurus">
        <form onSubmit={handleAddEmp}>
          <div className="row g-2">
            <div className="col-5">
              <TextField label="NIP" value={empForm.nip} onChange={(e) => setEmpForm({ ...empForm, nip: e.target.value })} required />
            </div>
            <div className="col-7">
              <SelectField
                label="Status"
                value={empForm.status}
                onChange={(e) => setEmpForm({ ...empForm, status: e.target.value as any })}
                options={[
                  { value: 'Tetap', label: 'Karyawan Tetap' },
                  { value: 'Kontrak', label: 'Karyawan Kontrak' },
                  { value: 'Pengurus', label: 'Pengurus Koperasi' },
                ]}
              />
            </div>
          </div>
          <TextField label="Nama Lengkap" value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} required />
          <div className="row g-2">
            <div className="col-6">
              <TextField label="Jabatan" value={empForm.position} onChange={(e) => setEmpForm({ ...empForm, position: e.target.value })} required />
            </div>
            <div className="col-6">
              <TextField label="Departemen" value={empForm.department} onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })} />
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <CurrencyField label="Gaji Pokok" value={empForm.baseSalary} onChange={(v) => setEmpForm({ ...empForm, baseSalary: v })} required />
            </div>
            <div className="col-6">
              <CurrencyField label="Tunjangan" value={empForm.allowance} onChange={(v) => setEmpForm({ ...empForm, allowance: v })} />
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <CurrencyField label="Potongan BPJS" value={empForm.bpjsDeduction} onChange={(v) => setEmpForm({ ...empForm, bpjsDeduction: v })} />
            </div>
            <div className="col-6">
              <TextField label="No. Rekening" value={empForm.bankAccount} onChange={(e) => setEmpForm({ ...empForm, bankAccount: e.target.value })} />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setEmpModal(false)}>Batal</Button>
            <Button type="submit" variant="primary">Simpan Data SDM</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={payModal} onClose={() => setPayModal(false)} title="Eksekusi Payroll Bulanan">
        <form onSubmit={handlePayroll}>
          <TextField label="Periode Penggajian" value={payForm.period} onChange={(e) => setPayForm({ ...payForm, period: e.target.value })} required />
          <SelectField
            label="Rekening Pembayar"
            value={payForm.cashAccountId}
            onChange={(e) => setPayForm({ ...payForm, cashAccountId: e.target.value })}
            options={state.cashAccounts.map((c) => ({ value: c.id, label: `${c.name} (${formatRupiah(c.balance)})` }))}
          />
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 mb-3">
            Sistem akan otomatis menghitung PPh 21 & BPJS untuk {state.employees.length} SDM, memotong saldo rekening, mencatat kewajiban pajak, dan memposting jurnal beban gaji.
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setPayModal(false)}>Batal</Button>
            <Button type="submit" variant="primary">Posting & Bayar Gaji</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
