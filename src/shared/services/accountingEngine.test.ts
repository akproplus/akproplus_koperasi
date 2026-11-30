import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateJournalBalance,
  applyJournalToCoa,
  buildSalesJournalLines,
  buildPayrollJournalLines,
  computeFinancialStatements,
  calculateMonthlyDepreciation,
} from './accountingEngine';
import { ChartOfAccount } from '../types/erp';

const sampleCoa: ChartOfAccount[] = [
  { code: '1101', name: 'Kas Operasional', type: 'Aset', normalBalance: 'Debit', balance: 10000000 },
  { code: '1120', name: 'Piutang Usaha', type: 'Aset', normalBalance: 'Debit', balance: 5000000 },
  { code: '1130', name: 'Persediaan Barang', type: 'Aset', normalBalance: 'Debit', balance: 20000000 },
  { code: '2130', name: 'PPN Keluaran', type: 'Kewajiban', normalBalance: 'Kredit', balance: 0 },
  { code: '2131', name: 'Utang PPh 21', type: 'Kewajiban', normalBalance: 'Kredit', balance: 0 },
  { code: '2132', name: 'Utang BPJS', type: 'Kewajiban', normalBalance: 'Kredit', balance: 0 },
  { code: '3101', name: 'Simpanan Pokok & Modal', type: 'Ekuitas', normalBalance: 'Kredit', balance: 35000000 },
  { code: '4101', name: 'Pendapatan Penjualan', type: 'Pendapatan', normalBalance: 'Kredit', balance: 0 },
  { code: '5101', name: 'Harga Pokok Penjualan', type: 'HPP', normalBalance: 'Debit', balance: 0 },
  { code: '6101', name: 'Beban Gaji', type: 'Beban', normalBalance: 'Debit', balance: 0 },
];

test('validateJournalBalance detects balanced and unbalanced lines', () => {
  const ok = validateJournalBalance([
    { debit: 500000, credit: 0 },
    { debit: 0, credit: 500000 },
  ]);
  assert.equal(ok.valid, true);
  assert.equal(ok.totalDebit, 500000);

  const bad = validateJournalBalance([
    { debit: 500000, credit: 0 },
    { debit: 0, credit: 400000 },
  ]);
  assert.equal(bad.valid, false);
  assert.equal(bad.difference, 100000);
});

test('buildSalesJournalLines creates balanced double-entry with PPN and HPP and preserves Balance Sheet equality', () => {
  const lines = buildSalesJournalLines(sampleCoa, {
    subtotal: 1000000,
    taxAmount: 110000,
    cogsAmount: 700000,
    isPaidImmediately: true,
    cashCoaCode: '1101',
  });
  const check = validateJournalBalance(lines);
  assert.equal(check.valid, true);
  assert.equal(check.totalDebit, 1810000);

  const updatedCoa = applyJournalToCoa(
    sampleCoa,
    lines.map((l, i) => ({ ...l, id: `L-${i}` }))
  );

  const summary = computeFinancialStatements(updatedCoa);
  assert.equal(summary.totalRevenue, 1000000);
  assert.equal(summary.totalCogs, 700000);
  assert.equal(summary.netShu, 300000);
  assert.equal(summary.isBalanceSheetBalanced, true);
});

test('buildPayrollJournalLines balances gross salary against net pay + PPh21 + BPJS', () => {
  const lines = buildPayrollJournalLines(sampleCoa, {
    totalGross: 10000000,
    totalPph21: 350000,
    totalBpjs: 400000,
    totalNet: 9250000,
    cashCoaCode: '1101',
  });
  const check = validateJournalBalance(lines);
  assert.equal(check.valid, true);
  assert.equal(check.totalDebit, 10000000);
});

test('calculateMonthlyDepreciation computes straight-line and respects residual value', () => {
  const dep = calculateMonthlyDepreciation(60000000, 12000000, 48, 'Garis Lurus', 0);
  assert.equal(dep, 1000000);

  const capped = calculateMonthlyDepreciation(60000000, 12000000, 48, 'Garis Lurus', 47500000);
  assert.equal(capped, 500000);
});
