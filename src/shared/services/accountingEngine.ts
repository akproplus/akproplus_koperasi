import {
  ChartOfAccount,
  JournalEntry,
  JournalLine,
  ModuleId,
  OpeningBalanceRow,
} from '../types/erp';

export interface JournalValidationResult {
  valid: boolean;
  totalDebit: number;
  totalCredit: number;
  difference: number;
  error?: string;
}

export function validateJournalBalance(
  lines: Pick<JournalLine, 'debit' | 'credit'>[]
): JournalValidationResult {
  if (lines.length === 0) {
    return {
      valid: false,
      totalDebit: 0,
      totalCredit: 0,
      difference: 0,
      error: 'Jurnal harus memiliki minimal 1 baris transaksi.',
    };
  }

  const totalDebit = Math.round(lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0));
  const totalCredit = Math.round(lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0));
  const difference = Math.abs(totalDebit - totalCredit);

  if (totalDebit === 0 && totalCredit === 0) {
    return {
      valid: false,
      totalDebit,
      totalCredit,
      difference,
      error: 'Nilai Debit dan Kredit tidak boleh nol semua.',
    };
  }

  if (difference > 0) {
    return {
      valid: false,
      totalDebit,
      totalCredit,
      difference,
      error: `Jurnal tidak seimbang (selisih Rp ${difference.toLocaleString('id-ID')}).`,
    };
  }

  return { valid: true, totalDebit, totalCredit, difference: 0 };
}

export function applyJournalToCoa(
  coa: ChartOfAccount[],
  lines: JournalLine[]
): ChartOfAccount[] {
  const deltaByCode = new Map<string, { debit: number; credit: number }>();

  for (const line of lines) {
    const prev = deltaByCode.get(line.accountCode) ?? { debit: 0, credit: 0 };
    deltaByCode.set(line.accountCode, {
      debit: prev.debit + (line.debit || 0),
      credit: prev.credit + (line.credit || 0),
    });
  }

  return coa.map((acct) => {
    const delta = deltaByCode.get(acct.code);
    if (!delta) return acct;

    const netChange =
      acct.normalBalance === 'Debit'
        ? delta.debit - delta.credit
        : delta.credit - delta.debit;

    return {
      ...acct,
      balance: acct.balance + netChange,
    };
  });
}

function getAccountName(coa: ChartOfAccount[], code: string, fallback: string): string {
  return coa.find((a) => a.code === code)?.name ?? fallback;
}

export function createAutoJournalEntry(params: {
  id: string;
  entryNo: string;
  date: string;
  sourceModule: ModuleId;
  referenceNo: string;
  description: string;
  createdBy: string;
  lines: Omit<JournalLine, 'id'>[];
}): JournalEntry {
  const fullLines: JournalLine[] = params.lines
    .filter((l) => l.debit > 0 || l.credit > 0)
    .map((l, idx) => ({
      ...l,
      id: `${params.id}-L${idx + 1}`,
    }));

  return {
    id: params.id,
    entryNo: params.entryNo,
    date: params.date,
    sourceModule: params.sourceModule,
    referenceNo: params.referenceNo,
    description: params.description,
    status: 'Posted',
    lines: fullLines,
    createdBy: params.createdBy,
    createdAt: new Date().toISOString(),
  };
}

export function buildSalesJournalLines(
  coa: ChartOfAccount[],
  opts: {
    subtotal: number;
    taxAmount: number;
    cogsAmount: number;
    isPaidImmediately: boolean;
    cashCoaCode?: string;
  }
): Omit<JournalLine, 'id'>[] {
  const debitCoa = opts.isPaidImmediately ? opts.cashCoaCode || '1101' : '1120';
  const debitName = opts.isPaidImmediately
    ? getAccountName(coa, debitCoa, 'Kas Operasional')
    : getAccountName(coa, '1120', 'Piutang Usaha');

  const lines: Omit<JournalLine, 'id'>[] = [
    {
      accountCode: debitCoa,
      accountName: debitName,
      debit: opts.subtotal + opts.taxAmount,
      credit: 0,
    },
    {
      accountCode: '4101',
      accountName: getAccountName(coa, '4101', 'Pendapatan Penjualan Unit Usaha'),
      debit: 0,
      credit: opts.subtotal,
    },
  ];

  if (opts.taxAmount > 0) {
    lines.push({
      accountCode: '2130',
      accountName: getAccountName(coa, '2130', 'PPN Keluaran'),
      debit: 0,
      credit: opts.taxAmount,
    });
  }

  if (opts.cogsAmount > 0) {
    lines.push(
      {
        accountCode: '5101',
        accountName: getAccountName(coa, '5101', 'Harga Pokok Penjualan'),
        debit: opts.cogsAmount,
        credit: 0,
      },
      {
        accountCode: '1130',
        accountName: getAccountName(coa, '1130', 'Persediaan Barang Dagang'),
        debit: 0,
        credit: opts.cogsAmount,
      }
    );
  }

  return lines;
}

export function buildPurchaseJournalLines(
  coa: ChartOfAccount[],
  opts: {
    subtotal: number;
    taxAmount: number;
    isPaidImmediately: boolean;
    cashCoaCode?: string;
  }
): Omit<JournalLine, 'id'>[] {
  const creditCoa = opts.isPaidImmediately ? opts.cashCoaCode || '1102' : '2110';
  const creditName = opts.isPaidImmediately
    ? getAccountName(coa, creditCoa, 'Bank BRI Koperasi')
    : getAccountName(coa, '2110', 'Utang Usaha Pemasok');

  const lines: Omit<JournalLine, 'id'>[] = [
    {
      accountCode: '1130',
      accountName: getAccountName(coa, '1130', 'Persediaan Barang Dagang'),
      debit: opts.subtotal,
      credit: 0,
    },
  ];

  if (opts.taxAmount > 0) {
    lines.push({
      accountCode: '1140',
      accountName: getAccountName(coa, '1140', 'PPN Masukan'),
      debit: opts.taxAmount,
      credit: 0,
    });
  }

  lines.push({
    accountCode: creditCoa,
    accountName: creditName,
    debit: 0,
    credit: opts.subtotal + opts.taxAmount,
  });

  return lines;
}

export function buildPayrollJournalLines(
  coa: ChartOfAccount[],
  opts: {
    totalGross: number;
    totalPph21: number;
    totalBpjs: number;
    totalNet: number;
    cashCoaCode?: string;
  }
): Omit<JournalLine, 'id'>[] {
  const cashCoa = opts.cashCoaCode || '1102';
  const lines: Omit<JournalLine, 'id'>[] = [
    {
      accountCode: '6101',
      accountName: getAccountName(coa, '6101', 'Beban Gaji & Tunjangan Pengurus/Staf'),
      debit: opts.totalGross,
      credit: 0,
    },
    {
      accountCode: cashCoa,
      accountName: getAccountName(coa, cashCoa, 'Bank BRI Koperasi'),
      debit: 0,
      credit: opts.totalNet,
    },
  ];

  if (opts.totalPph21 > 0) {
    lines.push({
      accountCode: '2131',
      accountName: getAccountName(coa, '2131', 'Utang PPh 21'),
      debit: 0,
      credit: opts.totalPph21,
    });
  }

  if (opts.totalBpjs > 0) {
    lines.push({
      accountCode: '2132',
      accountName: getAccountName(coa, '2132', 'Utang Iuran BPJS'),
      debit: 0,
      credit: opts.totalBpjs,
    });
  }

  return lines;
}

export function buildOpeningBalanceJournalLines(
  coa: ChartOfAccount[],
  rows: OpeningBalanceRow[]
): Omit<JournalLine, 'id'>[] {
  return rows
    .filter((r) => r.debit > 0 || r.credit > 0)
    .map((r) => ({
      accountCode: r.coaCode,
      accountName: getAccountName(coa, r.coaCode, r.coaName),
      debit: r.debit,
      credit: r.credit,
      memo: r.note || 'Saldo Awal Migrasi',
    }));
}

export interface FinancialSummary {
  totalRevenue: number;
  totalCogs: number;
  grossProfit: number;
  totalExpenses: number;
  netShu: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquityWithShu: number;
  isBalanceSheetBalanced: boolean;
}

export function computeFinancialStatements(coa: ChartOfAccount[]): FinancialSummary {
  let totalRevenue = 0;
  let totalCogs = 0;
  let totalExpenses = 0;
  let totalAssets = 0;
  let totalLiabilities = 0;
  let totalEquity = 0;

  for (const acct of coa) {
    if (acct.isHeader) continue;
    switch (acct.type) {
      case 'Pendapatan':
        totalRevenue += acct.balance;
        break;
      case 'HPP':
        totalCogs += acct.balance;
        break;
      case 'Beban':
        totalExpenses += acct.balance;
        break;
      case 'Aset':
        totalAssets += acct.balance;
        break;
      case 'Kewajiban':
        totalLiabilities += acct.balance;
        break;
      case 'Ekuitas':
        totalEquity += acct.balance;
        break;
    }
  }

  const grossProfit = totalRevenue - totalCogs;
  const netShu = grossProfit - totalExpenses;
  const totalEquityWithShu = totalEquity + netShu;
  const isBalanceSheetBalanced =
    Math.abs(Math.round(totalAssets) - Math.round(totalLiabilities + totalEquityWithShu)) <= 1;

  return {
    totalRevenue,
    totalCogs,
    grossProfit,
    totalExpenses,
    netShu,
    totalAssets,
    totalLiabilities,
    totalEquityWithShu,
    isBalanceSheetBalanced,
  };
}

export function calculateMonthlyDepreciation(
  cost: number,
  residualValue: number,
  usefulLifeMonths: number,
  method: 'Garis Lurus' | 'Saldo Menurun',
  accumulated: number
): number {
  if (usefulLifeMonths <= 0) return 0;
  const bookValue = Math.max(0, cost - accumulated);
  if (bookValue <= residualValue) return 0;

  if (method === 'Garis Lurus') {
    const monthly = Math.round((cost - residualValue) / usefulLifeMonths);
    return Math.min(monthly, bookValue - residualValue);
  }

  // Double declining monthly rate
  const annualRate = (2 / (usefulLifeMonths / 12));
  const monthly = Math.round((bookValue * annualRate) / 12);
  return Math.min(monthly, bookValue - residualValue);
}
