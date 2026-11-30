import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AuditLogEntry,
  BomItem,
  BudgetAllocation,
  CashBankAccount,
  CashBankTransaction,
  ChartOfAccount,
  CooperativeBranch,
  Employee,
  ErpDatabaseState,
  ErpUser,
  FixedAsset,
  InvestmentPortfolio,
  JournalEntry,
  JournalLine,
  MasterItem,
  MasterMember,
  MasterPartner,
  ModuleId,
  OpeningBalanceRow,
  PayrollRun,
  PermissionAction,
  PosTransaction,
  PurchaseOrder,
  RoleKey,
  SalesInvoice,
  SalesLine,
  SupplyItem,
  TenantProfile,
} from '../types/erp';
import {
  applyJournalToCoa,
  buildOpeningBalanceJournalLines,
  buildPayrollJournalLines,
  buildPurchaseJournalLines,
  buildSalesJournalLines,
  calculateMonthlyDepreciation,
  createAutoJournalEntry,
  validateJournalBalance,
} from './accountingEngine';
import { erpApiClient } from './apiClient';
import { initialErpDatabaseState } from './seedData';
import { ToastContainer, ToastMessage } from '../components/Toast';
import {
  BillingCycle,
  PaymentChannelId,
  SubscriptionPlanId,
  buildBillingCheckoutPayload,
  calculateSubscriptionQuote,
} from './subscriptionPlans';

const STORAGE_KEY = 'akpro_erp_db_v1';
const AUTH_STORAGE_KEY = 'akpro_erp_auth_v1';

interface ErpContextValue {
  state: ErpDatabaseState;
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  hasPermission: (moduleId: ModuleId, action?: PermissionAction) => boolean;
  notify: (type: ToastMessage['type'], title: string, message?: string) => void;
  resetDemoData: () => void;

  // Auth & Subscription
  isAuthenticated: boolean;
  currentUserEmail: string;
  loginSession: (email: string, role?: RoleKey) => void;
  logoutSession: () => void;
  registerCooperative: (input: {
    cooperativeName: string;
    adminName: string;
    email: string;
    phone: string;
    planId: SubscriptionPlanId;
    billingCycle: BillingCycle;
  }) => void;
  activateSubscription: (input: {
    planId: SubscriptionPlanId;
    billingCycle: BillingCycle;
    paymentChannel?: PaymentChannelId;
  }) => Promise<{ ok: boolean; orderId: string; amount: number }>;

  // Platform & RBAC
  setActiveRole: (role: RoleKey) => void;
  updateTenantProfile: (patch: Partial<TenantProfile>) => void;
  addUser: (user: Omit<ErpUser, 'id' | 'lastActiveAt'>) => void;
  toggleUserActive: (userId: string) => void;
  toggleRolePermission: (role: RoleKey, moduleId: ModuleId, action: PermissionAction) => void;

  // Master Data
  addMember: (member: Omit<MasterMember, 'id'>) => void;
  addPartner: (partner: Omit<MasterPartner, 'id'>) => void;
  addItem: (item: Omit<MasterItem, 'id'>) => void;
  addBranch: (branch: Omit<CooperativeBranch, 'id'>) => void;

  // Accounting
  postManualJournal: (input: {
    date: string;
    referenceNo: string;
    description: string;
    lines: Omit<JournalLine, 'id'>[];
  }) => { ok: boolean; error?: string };
  addCoaAccount: (acct: ChartOfAccount) => { ok: boolean; error?: string };

  // Cash & Bank
  createCashTransaction: (input: Omit<CashBankTransaction, 'id' | 'txNo' | 'reconciled'>) => { ok: boolean; error?: string };
  toggleReconcileCashTx: (txId: string) => void;

  // Sales
  createSalesInvoice: (input: {
    partnerId: string;
    branchId: string;
    date: string;
    dueDate: string;
    isPaidImmediately: boolean;
    lines: { itemId: string; qty: number; discount: number }[];
  }) => { ok: boolean; error?: string };
  markInvoicePaid: (invoiceId: string, cashAccountId: string) => void;

  // Purchasing
  createPurchaseOrder: (input: {
    supplierId: string;
    warehouseId: string;
    date: string;
    isPaidImmediately: boolean;
    lines: { itemId: string; qty: number; unitCost: number }[];
  }) => { ok: boolean; error?: string };

  // PoS
  checkoutPos: (input: {
    memberId?: string;
    paymentMethod: PosTransaction['paymentMethod'];
    amountTendered: number;
    items: { itemId: string; qty: number; discount: number }[];
  }) => { ok: boolean; receipt?: PosTransaction; error?: string };

  // Inventory
  adjustInventoryStock: (input: {
    itemId: string;
    newStock: number;
    note: string;
  }) => void;

  // Fixed Assets
  addFixedAsset: (asset: Omit<FixedAsset, 'id' | 'accumulatedDepreciation' | 'status'>) => void;
  runMonthlyDepreciation: () => void;

  // Supplies
  addSupplyItem: (item: Omit<SupplyItem, 'id'>) => void;
  recordSupplyUsage: (input: {
    supplyId: string;
    branchName: string;
    qty: number;
    requestedBy: string;
  }) => { ok: boolean; error?: string };

  // HRM
  addEmployee: (emp: Omit<Employee, 'id'>) => void;
  runPayroll: (period: string, cashAccountId: string) => { ok: boolean; error?: string };

  // Tax
  payTaxRecord: (taxId: string, cashAccountId: string) => void;

  // Manufacturing
  addBom: (bom: Omit<BomItem, 'id'>) => void;
  executeWorkOrder: (bomId: string, batchQty: number) => { ok: boolean; error?: string };

  // Budgeting
  addBudgetAllocation: (budget: Omit<BudgetAllocation, 'id' | 'realizedAmount'>) => void;

  // Investment
  addInvestment: (inv: Omit<InvestmentPortfolio, 'id' | 'realizedReturn' | 'status'>) => void;
  recordInvestmentYield: (investmentId: string, yieldAmount: number, cashAccountId: string) => void;

  // Migration
  upsertOpeningBalanceRow: (row: Omit<OpeningBalanceRow, 'id'> & { id?: string }) => void;
  deleteOpeningBalanceRow: (id: string) => void;
  postOpeningBalanceMigration: () => { ok: boolean; error?: string };
}

const ErpContext = createContext<ErpContextValue | null>(null);

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ErpDatabaseState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as ErpDatabaseState;
      }
    } catch {
      // Fallback to seed data
    }
    return initialErpDatabaseState;
  });

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [authSession, setAuthSession] = useState<{ authenticated: boolean; email: string }>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return { authenticated: true, email: 'hendra@karyamandiri.coop.id' };
      }
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return { authenticated: false, email: '' };
  });

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authSession));
    } catch {
      // ignore
    }
  }, [authSession]);

  useEffect(() => {
    erpApiClient.setTenantCode(state.tenant.code);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const notify = useCallback((type: ToastMessage['type'], title: string, message?: string) => {
    const id = uid('TST');
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const hasPermission = useCallback(
    (moduleId: ModuleId, action: PermissionAction = 'view') => {
      const roleMap = state.rolePermissions[state.activeRole];
      return Boolean(roleMap?.[moduleId]?.[action]);
    },
    [state.rolePermissions, state.activeRole]
  );

  const appendAudit = (
    prev: ErpDatabaseState,
    entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorRole'>
  ): AuditLogEntry[] => {
    const actor =
      prev.users.find((u) => u.role === prev.activeRole && u.active)?.name ||
      `Pengguna (${prev.activeRole})`;
    const log: AuditLogEntry = {
      id: uid('AUD'),
      timestamp: new Date().toISOString(),
      actorName: actor,
      actorRole: prev.activeRole,
      ...entry,
    };
    return [log, ...prev.auditLogs];
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(initialErpDatabaseState);
    setActiveModule('dashboard');
    notify('info', 'Data Demo Direset', 'Seluruh data 17 modul dikembalikan ke kondisi awal.');
  };

  const loginSession = (email: string, role: RoleKey = 'admin') => {
    setAuthSession({ authenticated: true, email });
    setState((prev) => ({
      ...prev,
      activeRole: role,
      auditLogs: appendAudit(prev, {
        moduleId: 'platform',
        action: 'POST',
        entityName: email,
        summary: `Login sesi simulasi web oleh ${email} (${role.toUpperCase()}).`,
      }),
    }));
    notify('success', 'Berhasil Masuk', `Selamat datang di simulasi AKPRO+, ${email}.`);
  };

  const logoutSession = () => {
    setAuthSession({ authenticated: false, email: '' });
    setActiveModule('dashboard');
    notify('info', 'Keluar dari Sesi', 'Anda kembali ke halaman masuk & pendaftaran.');
  };

  const registerCooperative = (input: {
    cooperativeName: string;
    adminName: string;
    email: string;
    phone: string;
    planId: SubscriptionPlanId;
    billingCycle: BillingCycle;
  }) => {
    const quote = calculateSubscriptionQuote(input.planId, input.billingCycle);
    const tenantCode = `KOP-${Math.floor(100 + Math.random() * 899)}`;
    setState((prev) => ({
      ...prev,
      tenant: {
        ...prev.tenant,
        code: tenantCode,
        name: input.cooperativeName,
        email: input.email,
        phone: input.phone,
        planId: quote.plan.id,
        planName: quote.plan.name,
        subscriptionStatus: 'Aktif',
        validUntil: quote.validUntilIso,
        maxUsers: quote.plan.maxUsers,
        maxBranches: quote.plan.maxBranches,
      },
      users: [
        {
          id: uid('USR'),
          name: input.adminName,
          email: input.email,
          role: 'admin',
          branchId: prev.branches[0]?.id || 'BR-01',
          active: true,
          lastActiveAt: new Date().toISOString(),
        },
        ...prev.users.slice(1),
      ],
      activeRole: 'admin',
      auditLogs: appendAudit(prev, {
        moduleId: 'platform',
        action: 'CREATE',
        entityName: input.cooperativeName,
        summary: `Registrasi tenant baru ${input.cooperativeName} (${quote.plan.name}).`,
      }),
    }));
    setAuthSession({ authenticated: true, email: input.email });
    notify(
      'success',
      'Pendaftaran Koperasi Berhasil',
      `${input.cooperativeName} aktif dengan paket ${quote.plan.name}.`
    );
  };

  const activateSubscription = async (input: {
    planId: SubscriptionPlanId;
    billingCycle: BillingCycle;
    paymentChannel?: PaymentChannelId;
  }) => {
    const quote = calculateSubscriptionQuote(input.planId, input.billingCycle);
    const payload = buildBillingCheckoutPayload({
      tenantCode: state.tenant.code,
      planId: input.planId,
      billingCycle: input.billingCycle,
      paymentChannel: input.paymentChannel ?? 'va_bnc',
      customerEmail: authSession.email || state.tenant.email,
      customerName: state.tenant.name,
    });

    // Siap dihubungkan ke backend REST endpoint (/api/v1/platform/billing-checkout)
    await erpApiClient.request('platform', '/billing-checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    setState((prev) => ({
      ...prev,
      tenant: {
        ...prev.tenant,
        planId: quote.plan.id,
        planName: quote.plan.name,
        subscriptionStatus: 'Aktif',
        validUntil: quote.validUntilIso,
        maxUsers: quote.plan.maxUsers,
        maxBranches: quote.plan.maxBranches,
      },
      auditLogs: appendAudit(prev, {
        moduleId: 'platform',
        action: 'POST',
        entityName: payload.orderId,
        summary: `Aktivasi langganan ${quote.plan.name} (${quote.cycle.label}) senilai Rp ${quote.finalPayableAmount.toLocaleString('id-ID')}.`,
      }),
    }));

    notify(
      'success',
      'Langganan Diaktifkan',
      `Paket ${quote.plan.name} (${quote.cycle.label}) aktif hingga ${quote.validUntilIso}.`
    );
    return { ok: true, orderId: payload.orderId, amount: quote.finalPayableAmount };
  };

  const setActiveRole = (role: RoleKey) => {
    setState((prev) => ({
      ...prev,
      activeRole: role,
      auditLogs: appendAudit(prev, {
        moduleId: 'platform',
        action: 'CONFIG',
        entityName: `Peran Aktif -> ${role}`,
        summary: `Simulasi perpindahan hak akses ke peran ${role.toUpperCase()}.`,
      }),
    }));
    notify('info', `Peran Aktif: ${role.toUpperCase()}`, 'Menu dan hak akses disesuaikan otomatis.');
  };

  const updateTenantProfile = (patch: Partial<TenantProfile>) => {
    setState((prev) => ({
      ...prev,
      tenant: { ...prev.tenant, ...patch },
      auditLogs: appendAudit(prev, {
        moduleId: 'platform',
        action: 'UPDATE',
        entityName: prev.tenant.name,
        summary: 'Pembaruan profil koperasi / langganan tenant.',
      }),
    }));
    notify('success', 'Profil Tenant Disimpan');
  };

  const addUser = (user: Omit<ErpUser, 'id' | 'lastActiveAt'>) => {
    setState((prev) => {
      if (prev.users.length >= prev.tenant.maxUsers) {
        notify('error', 'Kuota Pengguna Penuh', `Maksimal ${prev.tenant.maxUsers} pengguna pada paket aktif.`);
        return prev;
      }
      const created: ErpUser = {
        ...user,
        id: uid('USR'),
        lastActiveAt: new Date().toISOString(),
      };
      notify('success', 'Pengguna Ditambahkan', `${created.name} (${created.role})`);
      return {
        ...prev,
        users: [created, ...prev.users],
        auditLogs: appendAudit(prev, {
          moduleId: 'platform',
          action: 'CREATE',
          entityName: created.name,
          summary: `Penambahan pengguna baru dengan peran ${created.role}.`,
        }),
      };
    });
  };

  const toggleUserActive = (userId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
      auditLogs: appendAudit(prev, {
        moduleId: 'platform',
        action: 'UPDATE',
        entityName: userId,
        summary: 'Mengubah status aktif pengguna.',
      }),
    }));
  };

  const toggleRolePermission = (role: RoleKey, moduleId: ModuleId, action: PermissionAction) => {
    setState((prev) => {
      const curr = prev.rolePermissions[role][moduleId][action];
      return {
        ...prev,
        rolePermissions: {
          ...prev.rolePermissions,
          [role]: {
            ...prev.rolePermissions[role],
            [moduleId]: {
              ...prev.rolePermissions[role][moduleId],
              [action]: !curr,
            },
          },
        },
        auditLogs: appendAudit(prev, {
          moduleId: 'platform',
          action: 'CONFIG',
          entityName: `${role}:${moduleId}.${action}`,
          summary: `Mengubah izin ${action} modul ${moduleId} untuk peran ${role} menjadi ${!curr}.`,
        }),
      };
    });
  };

  const addMember = (member: Omit<MasterMember, 'id'>) => {
    setState((prev) => {
      const created: MasterMember = { ...member, id: uid('MEM') };
      return {
        ...prev,
        members: [created, ...prev.members],
        auditLogs: appendAudit(prev, {
          moduleId: 'master',
          action: 'CREATE',
          entityName: created.name,
          summary: `Registrasi anggota baru ${created.memberNo}.`,
        }),
      };
    });
    notify('success', 'Anggota Koperasi Tersimpan');
  };

  const addPartner = (partner: Omit<MasterPartner, 'id'>) => {
    setState((prev) => {
      const created: MasterPartner = { ...partner, id: uid('PRT') };
      return {
        ...prev,
        partners: [created, ...prev.partners],
        auditLogs: appendAudit(prev, {
          moduleId: 'master',
          action: 'CREATE',
          entityName: created.name,
          summary: `Menambahkan mitra ${created.type}: ${created.name}.`,
        }),
      };
    });
    notify('success', 'Mitra Bisnis Tersimpan');
  };

  const addItem = (item: Omit<MasterItem, 'id'>) => {
    setState((prev) => {
      const created: MasterItem = { ...item, id: uid('ITM') };
      return {
        ...prev,
        items: [created, ...prev.items],
        auditLogs: appendAudit(prev, {
          moduleId: 'master',
          action: 'CREATE',
          entityName: created.name,
          summary: `Menambahkan master item ${created.sku} (${created.name}).`,
        }),
      };
    });
    notify('success', 'Produk & Jasa Tersimpan');
  };

  const addBranch = (branch: Omit<CooperativeBranch, 'id'>) => {
    setState((prev) => {
      const created: CooperativeBranch = { ...branch, id: uid('BR') };
      return {
        ...prev,
        branches: [...prev.branches, created],
        auditLogs: appendAudit(prev, {
          moduleId: 'master',
          action: 'CREATE',
          entityName: created.name,
          summary: `Menambahkan unit usaha/cabang ${created.code}.`,
        }),
      };
    });
    notify('success', 'Unit Usaha Ditambahkan');
  };

  const postManualJournal = (input: {
    date: string;
    referenceNo: string;
    description: string;
    lines: Omit<JournalLine, 'id'>[];
  }) => {
    const check = validateJournalBalance(input.lines);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }
    setState((prev) => {
      const entryNo = `JU-${input.date.replace(/-/g, '').slice(0, 6)}-${String(prev.journals.length + 1).padStart(3, '0')}`;
      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo,
        date: input.date,
        sourceModule: 'accounting',
        referenceNo: input.referenceNo || entryNo,
        description: input.description,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Admin',
        lines: input.lines,
      });
      return {
        ...prev,
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'accounting',
          action: 'POST',
          entityName: journal.entryNo,
          summary: `Posting jurnal manual ${journal.entryNo} senilai Rp ${check.totalDebit.toLocaleString('id-ID')}.`,
        }),
      };
    });
    notify('success', 'Jurnal Umum Diposting');
    return { ok: true };
  };

  const addCoaAccount = (acct: ChartOfAccount) => {
    if (state.coa.some((c) => c.code === acct.code)) {
      return { ok: false, error: `Kode akun ${acct.code} sudah terdaftar.` };
    }
    setState((prev) => ({
      ...prev,
      coa: [...prev.coa, acct].sort((a, b) => a.code.localeCompare(b.code)),
      auditLogs: appendAudit(prev, {
        moduleId: 'accounting',
        action: 'CREATE',
        entityName: `${acct.code} ${acct.name}`,
        summary: `Menambahkan akun COA baru ${acct.code} (${acct.type}).`,
      }),
    }));
    notify('success', 'Akun COA Ditambahkan');
    return { ok: true };
  };

  const createCashTransaction = (
    input: Omit<CashBankTransaction, 'id' | 'txNo' | 'reconciled'>
  ) => {
    if (input.amount <= 0) {
      return { ok: false, error: 'Nominal transaksi harus lebih dari Rp 0.' };
    }
    setState((prev) => {
      const srcAcct = prev.cashAccounts.find((a) => a.id === input.accountId);
      if (!srcAcct) return prev;
      const prefix = input.type === 'Kas Masuk' ? 'KM' : input.type === 'Kas Keluar' ? 'KK' : 'TRF';
      const txNo = `${prefix}-${input.date.replace(/-/g, '').slice(0, 6)}-${String(prev.cashTransactions.length + 1).padStart(3, '0')}`;
      const newTx: CashBankTransaction = {
        ...input,
        id: uid('CBT'),
        txNo,
        reconciled: false,
      };

      const targetAcct = input.targetAccountId
        ? prev.cashAccounts.find((a) => a.id === input.targetAccountId)
        : undefined;

      const updatedAccounts: CashBankAccount[] = prev.cashAccounts.map((a) => {
        if (a.id === input.accountId) {
          const delta = input.type === 'Kas Masuk' ? input.amount : -input.amount;
          return { ...a, balance: a.balance + delta };
        }
        if (input.type === 'Transfer' && targetAcct && a.id === targetAcct.id) {
          return { ...a, balance: a.balance + input.amount };
        }
        return a;
      });

      const contraCoa =
        input.type === 'Transfer' && targetAcct
          ? targetAcct.coaCode
          : input.contraCoaCode;
      const contraName =
        prev.coa.find((c) => c.code === contraCoa)?.name || 'Akun Lawan';

      const journalLines: Omit<JournalLine, 'id'>[] =
        input.type === 'Kas Masuk'
          ? [
              { accountCode: srcAcct.coaCode, accountName: srcAcct.name, debit: input.amount, credit: 0 },
              { accountCode: contraCoa, accountName: contraName, debit: 0, credit: input.amount },
            ]
          : [
              { accountCode: contraCoa, accountName: contraName, debit: input.amount, credit: 0 },
              { accountCode: srcAcct.coaCode, accountName: srcAcct.name, debit: 0, credit: input.amount },
            ];

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-${txNo}`,
        date: input.date,
        sourceModule: 'cash_bank',
        referenceNo: txNo,
        description: `${input.type}: ${input.description}`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Kasir',
        lines: journalLines,
      });

      return {
        ...prev,
        cashAccounts: updatedAccounts,
        cashTransactions: [newTx, ...prev.cashTransactions],
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'cash_bank',
          action: 'POST',
          entityName: txNo,
          summary: `${input.type} sebesar Rp ${input.amount.toLocaleString('id-ID')} (${srcAcct.name}).`,
        }),
      };
    });
    notify('success', 'Transaksi Kas & Bank Diposting', 'Saldo rekening & jurnal akuntansi diperbarui otomatis.');
    return { ok: true };
  };

  const toggleReconcileCashTx = (txId: string) => {
    setState((prev) => ({
      ...prev,
      cashTransactions: prev.cashTransactions.map((t) =>
        t.id === txId ? { ...t, reconciled: !t.reconciled } : t
      ),
    }));
  };

  const createSalesInvoice = (input: {
    partnerId: string;
    branchId: string;
    date: string;
    dueDate: string;
    isPaidImmediately: boolean;
    lines: { itemId: string; qty: number; discount: number }[];
  }) => {
    if (input.lines.length === 0) {
      return { ok: false, error: 'Tambahkan minimal 1 item penjualan.' };
    }
    const partner = state.partners.find((p) => p.id === input.partnerId);
    if (!partner) return { ok: false, error: 'Pelanggan tidak valid.' };

    let subtotal = 0;
    let taxAmount = 0;
    let cogsAmount = 0;
    const builtLines: SalesLine[] = [];

    for (const l of input.lines) {
      const item = state.items.find((i) => i.id === l.itemId);
      if (!item || l.qty <= 0) continue;
      if (item.stock < l.qty) {
        return { ok: false, error: `Stok ${item.name} tidak mencukupi (tersedia ${item.stock}).` };
      }
      const lineSub = Math.max(0, l.qty * item.sellPrice - (l.discount || 0));
      const taxRate = item.taxable ? 11 : 0;
      const lineTax = Math.round((lineSub * taxRate) / 100);
      subtotal += lineSub;
      taxAmount += lineTax;
      cogsAmount += l.qty * item.costPrice;
      builtLines.push({
        itemId: item.id,
        itemName: item.name,
        qty: l.qty,
        unitPrice: item.sellPrice,
        discount: l.discount || 0,
        taxRate,
        lineTotal: lineSub,
      });
    }

    if (builtLines.length === 0) {
      return { ok: false, error: 'Tidak ada baris penjualan yang valid.' };
    }

    const total = subtotal + taxAmount;

    setState((prev) => {
      const invNo = `INV-${input.date.replace(/-/g, '').slice(0, 6)}-${String(prev.salesInvoices.length + 16).padStart(3, '0')}`;
      const invoice: SalesInvoice = {
        id: uid('SLS'),
        invoiceNo: invNo,
        date: input.date,
        dueDate: input.dueDate,
        partnerId: partner.id,
        partnerName: partner.name,
        branchId: input.branchId,
        paymentStatus: input.isPaidImmediately ? 'Lunas' : 'Belum Lunas',
        subtotal,
        taxAmount,
        total,
        paidAmount: input.isPaidImmediately ? total : 0,
        lines: builtLines,
      };

      const updatedItems = prev.items.map((it) => {
        const used = builtLines.find((b) => b.itemId === it.id);
        return used ? { ...it, stock: it.stock - used.qty } : it;
      });

      const newMovements = builtLines.map((b) => {
        const it = updatedItems.find((i) => i.id === b.itemId)!;
        return {
          id: uid('STK'),
          date: input.date,
          itemId: b.itemId,
          itemName: b.itemName,
          warehouseId: it.warehouseId,
          sourceModule: 'sales' as ModuleId,
          referenceNo: invNo,
          type: 'Keluar' as const,
          qtyDelta: -b.qty,
          balanceAfter: it.stock,
          unitCost: it.costPrice,
          note: `Penjualan ${invNo} - ${partner.name}`,
        };
      });

      const updatedCashAccounts = input.isPaidImmediately
        ? prev.cashAccounts.map((ca) =>
            ca.coaCode === '1102' ? { ...ca, balance: ca.balance + total } : ca
          )
        : prev.cashAccounts;

      const journalLines = buildSalesJournalLines(prev.coa, {
        subtotal,
        taxAmount,
        cogsAmount,
        isPaidImmediately: input.isPaidImmediately,
        cashCoaCode: '1102',
      });

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-${invNo}`,
        date: input.date,
        sourceModule: 'sales',
        referenceNo: invNo,
        description: `Faktur penjualan ${invNo} - ${partner.name}`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Staff',
        lines: journalLines,
      });

      const taxRows =
        taxAmount > 0
          ? [
              {
                id: uid('TAX'),
                date: input.date,
                period: input.date.slice(0, 7),
                taxType: 'PPN Keluaran' as const,
                sourceModule: 'sales' as ModuleId,
                referenceNo: invNo,
                dpp: subtotal,
                taxAmount,
                status: 'Terhitung' as const,
              },
              ...prev.taxRecords,
            ]
          : prev.taxRecords;

      return {
        ...prev,
        salesInvoices: [invoice, ...prev.salesInvoices],
        items: updatedItems,
        stockMovements: [...newMovements, ...prev.stockMovements],
        cashAccounts: updatedCashAccounts,
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        taxRecords: taxRows,
        auditLogs: appendAudit(prev, {
          moduleId: 'sales',
          action: 'POST',
          entityName: invNo,
          summary: `Faktur penjualan ${invNo} senilai Rp ${total.toLocaleString('id-ID')} (${invoice.paymentStatus}).`,
        }),
      };
    });
    notify('success', 'Faktur Penjualan Diterbitkan', 'Stok gudang, pajak PPN, dan jurnal akuntansi otomatis diperbarui.');
    return { ok: true };
  };

  const markInvoicePaid = (invoiceId: string, cashAccountId: string) => {
    setState((prev) => {
      const inv = prev.salesInvoices.find((s) => s.id === invoiceId);
      const ca = prev.cashAccounts.find((c) => c.id === cashAccountId);
      if (!inv || !ca || inv.paymentStatus === 'Lunas') return prev;
      const remaining = inv.total - inv.paidAmount;

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-PAY-${inv.invoiceNo}`,
        date: todayIso(),
        sourceModule: 'sales',
        referenceNo: inv.invoiceNo,
        description: `Pelunasan piutang ${inv.invoiceNo} - ${inv.partnerName}`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Kasir',
        lines: [
          { accountCode: ca.coaCode, accountName: ca.name, debit: remaining, credit: 0 },
          { accountCode: '1120', accountName: 'Piutang Usaha', debit: 0, credit: remaining },
        ],
      });

      return {
        ...prev,
        salesInvoices: prev.salesInvoices.map((s) =>
          s.id === invoiceId ? { ...s, paymentStatus: 'Lunas', paidAmount: s.total } : s
        ),
        cashAccounts: prev.cashAccounts.map((c) =>
          c.id === cashAccountId ? { ...c, balance: c.balance + remaining } : c
        ),
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'sales',
          action: 'APPROVE',
          entityName: inv.invoiceNo,
          summary: `Pelunasan piutang ${inv.invoiceNo} masuk ke ${ca.name} Rp ${remaining.toLocaleString('id-ID')}.`,
        }),
      };
    });
    notify('success', 'Piutang Dilunasi');
  };

  const createPurchaseOrder = (input: {
    supplierId: string;
    warehouseId: string;
    date: string;
    isPaidImmediately: boolean;
    lines: { itemId: string; qty: number; unitCost: number }[];
  }) => {
    if (input.lines.length === 0) {
      return { ok: false, error: 'Tambahkan minimal 1 item pembelian.' };
    }
    const supplier = state.partners.find((p) => p.id === input.supplierId);
    if (!supplier) return { ok: false, error: 'Pemasok tidak valid.' };

    let subtotal = 0;
    let taxAmount = 0;
    const builtLines: SalesLine[] = [];

    for (const l of input.lines) {
      const item = state.items.find((i) => i.id === l.itemId);
      if (!item || l.qty <= 0) continue;
      const lineSub = l.qty * l.unitCost;
      const taxRate = item.taxable ? 11 : 0;
      const lineTax = Math.round((lineSub * taxRate) / 100);
      subtotal += lineSub;
      taxAmount += lineTax;
      builtLines.push({
        itemId: item.id,
        itemName: item.name,
        qty: l.qty,
        unitPrice: l.unitCost,
        discount: 0,
        taxRate,
        lineTotal: lineSub,
      });
    }

    if (builtLines.length === 0) {
      return { ok: false, error: 'Baris pembelian tidak valid.' };
    }
    const total = subtotal + taxAmount;

    setState((prev) => {
      const poNo = `PO-${input.date.replace(/-/g, '').slice(0, 6)}-${String(prev.purchaseOrders.length + 9).padStart(3, '0')}`;
      const po: PurchaseOrder = {
        id: uid('PO'),
        poNo,
        date: input.date,
        supplierId: supplier.id,
        supplierName: supplier.name,
        warehouseId: input.warehouseId,
        status: input.isPaidImmediately ? 'Lunas' : 'Diterima',
        subtotal,
        taxAmount,
        total,
        lines: builtLines,
      };

      const updatedItems = prev.items.map((it) => {
        const bought = builtLines.find((b) => b.itemId === it.id);
        return bought
          ? { ...it, stock: it.stock + bought.qty, costPrice: bought.unitPrice }
          : it;
      });

      const movements = builtLines.map((b) => {
        const it = updatedItems.find((i) => i.id === b.itemId)!;
        return {
          id: uid('STK'),
          date: input.date,
          itemId: b.itemId,
          itemName: b.itemName,
          warehouseId: input.warehouseId,
          sourceModule: 'purchasing' as ModuleId,
          referenceNo: poNo,
          type: 'Masuk' as const,
          qtyDelta: b.qty,
          balanceAfter: it.stock,
          unitCost: b.unitPrice,
          note: `Penerimaan PO ${poNo} - ${supplier.name}`,
        };
      });

      const updatedCash = input.isPaidImmediately
        ? prev.cashAccounts.map((c) =>
            c.coaCode === '1102' ? { ...c, balance: c.balance - total } : c
          )
        : prev.cashAccounts;

      const journalLines = buildPurchaseJournalLines(prev.coa, {
        subtotal,
        taxAmount,
        isPaidImmediately: input.isPaidImmediately,
        cashCoaCode: '1102',
      });

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-${poNo}`,
        date: input.date,
        sourceModule: 'purchasing',
        referenceNo: poNo,
        description: `Pembelian barang ${poNo} - ${supplier.name}`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Staff',
        lines: journalLines,
      });

      const taxRows =
        taxAmount > 0
          ? [
              {
                id: uid('TAX'),
                date: input.date,
                period: input.date.slice(0, 7),
                taxType: 'PPN Masukan' as const,
                sourceModule: 'purchasing' as ModuleId,
                referenceNo: poNo,
                dpp: subtotal,
                taxAmount,
                status: 'Terhitung' as const,
              },
              ...prev.taxRecords,
            ]
          : prev.taxRecords;

      return {
        ...prev,
        purchaseOrders: [po, ...prev.purchaseOrders],
        items: updatedItems,
        stockMovements: [...movements, ...prev.stockMovements],
        cashAccounts: updatedCash,
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        taxRecords: taxRows,
        auditLogs: appendAudit(prev, {
          moduleId: 'purchasing',
          action: 'POST',
          entityName: poNo,
          summary: `Pembelian ${poNo} dari ${supplier.name} senilai Rp ${total.toLocaleString('id-ID')}.`,
        }),
      };
    });

    notify('success', 'Pembelian Barang Diposting', 'Stok bertambah & jurnal persediaan otomatis tercatat.');
    return { ok: true };
  };

  const checkoutPos = (input: {
    memberId?: string;
    paymentMethod: PosTransaction['paymentMethod'];
    amountTendered: number;
    items: { itemId: string; qty: number; discount: number }[];
  }) => {
    if (input.items.length === 0) {
      return { ok: false, error: 'Keranjang kasir masih kosong.' };
    }

    let subtotal = 0;
    let discountTotal = 0;
    let taxAmount = 0;
    let cogsAmount = 0;
    const builtItems: SalesLine[] = [];

    for (const line of input.items) {
      const item = state.items.find((i) => i.id === line.itemId);
      if (!item || line.qty <= 0) continue;
      if (item.stock < line.qty) {
        return { ok: false, error: `Stok ${item.name} kurang (sisa ${item.stock}).` };
      }
      const gross = line.qty * item.sellPrice;
      const disc = Math.min(gross, line.discount || 0);
      const net = gross - disc;
      const taxRate = item.taxable ? 11 : 0;
      const lineTax = Math.round((net * taxRate) / 100);
      subtotal += net;
      discountTotal += disc;
      taxAmount += lineTax;
      cogsAmount += line.qty * item.costPrice;
      builtItems.push({
        itemId: item.id,
        itemName: item.name,
        qty: line.qty,
        unitPrice: item.sellPrice,
        discount: disc,
        taxRate,
        lineTotal: net,
      });
    }

    const total = subtotal + taxAmount;
    if (input.paymentMethod === 'Tunai' && input.amountTendered < total) {
      return { ok: false, error: 'Uang tunai yang dibayarkan kurang dari total tagihan.' };
    }

    const tendered = input.paymentMethod === 'Tunai' ? input.amountTendered : total;
    const changeAmount = Math.max(0, tendered - total);
    const member = state.members.find((m) => m.id === input.memberId);
    const receiptNo = `STR-${todayIso().replace(/-/g, '')}-${String(state.posTransactions.length + 1).padStart(3, '0')}`;
    const cashierName = state.users.find((u) => u.role === state.activeRole)?.name || 'Kasir Waserda';

    const receipt: PosTransaction = {
      id: uid('POS'),
      receiptNo,
      date: new Date().toISOString(),
      cashierName,
      memberId: member?.id,
      memberName: member ? member.name : 'Pelanggan Umum',
      paymentMethod: input.paymentMethod,
      subtotal,
      discountTotal,
      taxAmount,
      total,
      amountTendered: tendered,
      changeAmount,
      items: builtItems,
    };

    setState((prev) => {
      const updatedItems = prev.items.map((it) => {
        const sold = builtItems.find((b) => b.itemId === it.id);
        return sold ? { ...it, stock: it.stock - sold.qty } : it;
      });

      const movements = builtItems.map((b) => {
        const it = updatedItems.find((i) => i.id === b.itemId)!;
        return {
          id: uid('STK'),
          date: todayIso(),
          itemId: b.itemId,
          itemName: b.itemName,
          warehouseId: it.warehouseId,
          sourceModule: 'pos' as ModuleId,
          referenceNo: receiptNo,
          type: 'Keluar' as const,
          qtyDelta: -b.qty,
          balanceAfter: it.stock,
          unitCost: it.costPrice,
          note: `PoS Kasir ${receiptNo}`,
        };
      });

      const cashCoa = input.paymentMethod === 'Tunai' ? '1101' : '1102';
      const updatedCash = prev.cashAccounts.map((ca) =>
        ca.coaCode === cashCoa ? { ...ca, balance: ca.balance + total } : ca
      );

      const updatedMembers = member
        ? prev.members.map((m) =>
            m.id === member.id
              ? { ...m, shuPoints: m.shuPoints + Math.max(1, Math.floor(total / 10000)) }
              : m
          )
        : prev.members;

      const journalLines = buildSalesJournalLines(prev.coa, {
        subtotal,
        taxAmount,
        cogsAmount,
        isPaidImmediately: true,
        cashCoaCode: cashCoa,
      });

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-${receiptNo}`,
        date: todayIso(),
        sourceModule: 'pos',
        referenceNo: receiptNo,
        description: `Penjualan PoS ${receiptNo} (${input.paymentMethod})`,
        createdBy: cashierName,
        lines: journalLines,
      });

      const taxRows =
        taxAmount > 0
          ? [
              {
                id: uid('TAX'),
                date: todayIso(),
                period: todayIso().slice(0, 7),
                taxType: 'PPN Keluaran' as const,
                sourceModule: 'pos' as ModuleId,
                referenceNo: receiptNo,
                dpp: subtotal,
                taxAmount,
                status: 'Terhitung' as const,
              },
              ...prev.taxRecords,
            ]
          : prev.taxRecords;

      return {
        ...prev,
        posTransactions: [receipt, ...prev.posTransactions],
        items: updatedItems,
        stockMovements: [...movements, ...prev.stockMovements],
        cashAccounts: updatedCash,
        members: updatedMembers,
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        taxRecords: taxRows,
        auditLogs: appendAudit(prev, {
          moduleId: 'pos',
          action: 'POST',
          entityName: receiptNo,
          summary: `Checkout PoS ${receiptNo} senilai Rp ${total.toLocaleString('id-ID')} (${receipt.memberName}).`,
        }),
      };
    });

    notify('success', `Transaksi PoS ${receiptNo} Berhasil`, 'Stok, kas, poin SHU anggota, dan jurnal telah diperbarui.');
    return { ok: true, receipt };
  };

  const adjustInventoryStock = (input: { itemId: string; newStock: number; note: string }) => {
    setState((prev) => {
      const item = prev.items.find((i) => i.id === input.itemId);
      if (!item) return prev;
      const delta = input.newStock - item.stock;
      if (delta === 0) return prev;

      const movement = {
        id: uid('STK'),
        date: todayIso(),
        itemId: item.id,
        itemName: item.name,
        warehouseId: item.warehouseId,
        sourceModule: 'inventory' as ModuleId,
        referenceNo: `OPN-${todayIso().replace(/-/g, '')}`,
        type: 'Penyesuaian' as const,
        qtyDelta: delta,
        balanceAfter: input.newStock,
        unitCost: item.costPrice,
        note: input.note || 'Stock Opname',
      };

      return {
        ...prev,
        items: prev.items.map((i) => (i.id === item.id ? { ...i, stock: input.newStock } : i)),
        stockMovements: [movement, ...prev.stockMovements],
        auditLogs: appendAudit(prev, {
          moduleId: 'inventory',
          action: 'UPDATE',
          entityName: item.sku,
          summary: `Penyesuaian stok ${item.name} dari ${item.stock} menjadi ${input.newStock}.`,
        }),
      };
    });
    notify('success', 'Stok Persediaan Diperbarui');
  };

  const addFixedAsset = (asset: Omit<FixedAsset, 'id' | 'accumulatedDepreciation' | 'status'>) => {
    setState((prev) => {
      const created: FixedAsset = {
        ...asset,
        id: uid('AST'),
        accumulatedDepreciation: 0,
        status: 'Aktif',
      };
      return {
        ...prev,
        fixedAssets: [created, ...prev.fixedAssets],
        auditLogs: appendAudit(prev, {
          moduleId: 'fixed_assets',
          action: 'CREATE',
          entityName: created.assetCode,
          summary: `Pencatatan aset ${created.category}: ${created.name} (Rp ${created.acquisitionCost.toLocaleString('id-ID')}).`,
        }),
      };
    });
    notify('success', 'Aset Tetap Didaftarkan');
  };

  const runMonthlyDepreciation = () => {
    setState((prev) => {
      const lines: Omit<JournalLine, 'id'>[] = [];
      let totalDep = 0;

      const updatedAssets = prev.fixedAssets.map((a) => {
        if (a.status !== 'Aktif') return a;
        const dep = calculateMonthlyDepreciation(
          a.acquisitionCost,
          a.residualValue,
          a.usefulLifeMonths,
          a.method,
          a.accumulatedDepreciation
        );
        if (dep <= 0) return a;
        totalDep += dep;
        lines.push(
          {
            accountCode: a.coaExpenseCode,
            accountName: 'Beban Penyusutan & Amortisasi',
            debit: dep,
            credit: 0,
            memo: `${a.assetCode} - ${a.name}`,
          },
          {
            accountCode: a.coaAccumCode,
            accountName:
              a.category === 'Berwujud'
                ? 'Akumulasi Penyusutan Aset Tetap'
                : 'Akumulasi Amortisasi Aset Tidak Berwujud',
            debit: 0,
            credit: dep,
            memo: `${a.assetCode} - ${a.name}`,
          }
        );
        return { ...a, accumulatedDepreciation: a.accumulatedDepreciation + dep };
      });

      if (totalDep <= 0) {
        notify('info', 'Tidak Ada Penyusutan Baru', 'Seluruh aset telah mencapai nilai residu.');
        return prev;
      }

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-DEP-${todayIso().slice(0, 7).replace('-', '')}`,
        date: todayIso(),
        sourceModule: 'fixed_assets',
        referenceNo: `DEP-${todayIso().slice(0, 7)}`,
        description: 'Penyusutan & amortisasi aset tetap bulanan',
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Akuntansi',
        lines,
      });

      notify('success', 'Penyusutan Bulanan Diposting', `Total beban Rp ${totalDep.toLocaleString('id-ID')} masuk ke Jurnal.`);
      return {
        ...prev,
        fixedAssets: updatedAssets,
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'fixed_assets',
          action: 'POST',
          entityName: journal.entryNo,
          summary: `Posting penyusutan/amortisasi bulanan sebesar Rp ${totalDep.toLocaleString('id-ID')}.`,
        }),
      };
    });
  };

  const addSupplyItem = (item: Omit<SupplyItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      supplies: [{ ...item, id: uid('SUP') }, ...prev.supplies],
      auditLogs: appendAudit(prev, {
        moduleId: 'supplies',
        action: 'CREATE',
        entityName: item.name,
        summary: `Menambah item perlengkapan ${item.code}.`,
      }),
    }));
    notify('success', 'Perlengkapan Ditambahkan');
  };

  const recordSupplyUsage = (input: {
    supplyId: string;
    branchName: string;
    qty: number;
    requestedBy: string;
  }) => {
    const supply = state.supplies.find((s) => s.id === input.supplyId);
    if (!supply) return { ok: false, error: 'Perlengkapan tidak ditemukan.' };
    if (input.qty <= 0 || input.qty > supply.stock) {
      return { ok: false, error: `Jumlah pemakaian tidak valid (stok: ${supply.stock}).` };
    }
    const totalCost = input.qty * supply.unitCost;

    setState((prev) => {
      const usage = {
        id: uid('USG'),
        date: todayIso(),
        supplyId: supply.id,
        supplyName: supply.name,
        branchName: input.branchName,
        qty: input.qty,
        totalCost,
        requestedBy: input.requestedBy,
      };
      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-PRL-${String(prev.supplyUsages.length + 1).padStart(3, '0')}`,
        date: todayIso(),
        sourceModule: 'supplies',
        referenceNo: usage.id,
        description: `Pemakaian perlengkapan ${supply.name} (${input.branchName})`,
        createdBy: input.requestedBy,
        lines: [
          { accountCode: '6102', accountName: 'Beban Perlengkapan & Operasional Toko', debit: totalCost, credit: 0 },
          { accountCode: '1135', accountName: 'Perlengkapan Operasional', debit: 0, credit: totalCost },
        ],
      });
      return {
        ...prev,
        supplies: prev.supplies.map((s) =>
          s.id === supply.id ? { ...s, stock: s.stock - input.qty } : s
        ),
        supplyUsages: [usage, ...prev.supplyUsages],
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'supplies',
          action: 'POST',
          entityName: supply.code,
          summary: `Pemakaian ${input.qty} ${supply.unit} ${supply.name} senilai Rp ${totalCost.toLocaleString('id-ID')}.`,
        }),
      };
    });
    notify('success', 'Pemakaian Perlengkapan Dicatat');
    return { ok: true };
  };

  const addEmployee = (emp: Omit<Employee, 'id'>) => {
    setState((prev) => ({
      ...prev,
      employees: [{ ...emp, id: uid('EMP') }, ...prev.employees],
      auditLogs: appendAudit(prev, {
        moduleId: 'hrm',
        action: 'CREATE',
        entityName: emp.name,
        summary: `Penambahan data SDM ${emp.nip} (${emp.position}).`,
      }),
    }));
    notify('success', 'Data Karyawan Disimpan');
  };

  const runPayroll = (period: string, cashAccountId: string) => {
    const cashAcct = state.cashAccounts.find((c) => c.id === cashAccountId);
    if (!cashAcct) return { ok: false, error: 'Rekening pembayar tidak valid.' };

    const totalGross = state.employees.reduce((s, e) => s + e.baseSalary + e.allowance, 0);
    const totalBpjs = state.employees.reduce((s, e) => s + e.bpjsDeduction, 0);
    const totalPph21 = state.employees.reduce((s, e) => {
      const gross = e.baseSalary + e.allowance;
      const rate = gross > 7000000 ? 0.035 : gross > 5500000 ? 0.015 : 0;
      return s + Math.round(gross * rate);
    }, 0);
    const totalNet = totalGross - totalBpjs - totalPph21;

    setState((prev) => {
      const run: PayrollRun = {
        id: uid('PAY'),
        period,
        runDate: todayIso(),
        totalGross,
        totalPph21,
        totalBpjs,
        totalNet,
        employeeCount: prev.employees.length,
        status: 'Dibayar',
      };

      const journalLines = buildPayrollJournalLines(prev.coa, {
        totalGross,
        totalPph21,
        totalBpjs,
        totalNet,
        cashCoaCode: cashAcct.coaCode,
      });

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-PAY-${String(prev.payrollRuns.length + 1).padStart(3, '0')}`,
        date: todayIso(),
        sourceModule: 'hrm',
        referenceNo: run.id,
        description: `Penggajian periode ${period}`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'HRD',
        lines: journalLines,
      });

      const newTax =
        totalPph21 > 0
          ? [
              {
                id: uid('TAX'),
                date: todayIso(),
                period: todayIso().slice(0, 7),
                taxType: 'PPh 21' as const,
                sourceModule: 'hrm' as ModuleId,
                referenceNo: run.id,
                dpp: totalGross,
                taxAmount: totalPph21,
                status: 'Terhitung' as const,
              },
              ...prev.taxRecords,
            ]
          : prev.taxRecords;

      return {
        ...prev,
        payrollRuns: [run, ...prev.payrollRuns],
        cashAccounts: prev.cashAccounts.map((c) =>
          c.id === cashAccountId ? { ...c, balance: c.balance - totalNet } : c
        ),
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        taxRecords: newTax,
        auditLogs: appendAudit(prev, {
          moduleId: 'hrm',
          action: 'POST',
          entityName: period,
          summary: `Eksekusi payroll ${period} untuk ${prev.employees.length} SDM (Neto Rp ${totalNet.toLocaleString('id-ID')}).`,
        }),
      };
    });

    notify('success', `Penggajian ${period} Diposting`, 'Saldo bank, utang PPh 21, dan jurnal gaji diperbarui.');
    return { ok: true };
  };

  const payTaxRecord = (taxId: string, cashAccountId: string) => {
    setState((prev) => {
      const tx = prev.taxRecords.find((t) => t.id === taxId);
      const ca = prev.cashAccounts.find((c) => c.id === cashAccountId);
      if (!tx || !ca || tx.status === 'Disetor') return prev;

      const debitCoa =
        tx.taxType === 'PPN Keluaran'
          ? '2130'
          : tx.taxType === 'PPh 21'
          ? '2131'
          : '6104';

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-TAX-${tx.id}`,
        date: todayIso(),
        sourceModule: 'tax',
        referenceNo: tx.referenceNo,
        description: `Penyetoran ${tx.taxType} (${tx.period})`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Pajak',
        lines: [
          { accountCode: debitCoa, accountName: tx.taxType, debit: tx.taxAmount, credit: 0 },
          { accountCode: ca.coaCode, accountName: ca.name, debit: 0, credit: tx.taxAmount },
        ],
      });

      return {
        ...prev,
        taxRecords: prev.taxRecords.map((t) =>
          t.id === taxId ? { ...t, status: 'Disetor' } : t
        ),
        cashAccounts: prev.cashAccounts.map((c) =>
          c.id === cashAccountId ? { ...c, balance: c.balance - tx.taxAmount } : c
        ),
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'tax',
          action: 'POST',
          entityName: tx.taxType,
          summary: `Setor pajak ${tx.taxType} masa ${tx.period} Rp ${tx.taxAmount.toLocaleString('id-ID')}.`,
        }),
      };
    });
    notify('success', 'Setoran Pajak Tercatat');
  };

  const addBom = (bom: Omit<BomItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      boms: [{ ...bom, id: uid('BOM') }, ...prev.boms],
      auditLogs: appendAudit(prev, {
        moduleId: 'manufacturing',
        action: 'CREATE',
        entityName: bom.bomCode,
        summary: `Membuat resep BOM ${bom.bomCode} untuk ${bom.finishedItemName}.`,
      }),
    }));
    notify('success', 'Resep Produksi (BOM) Tersimpan');
  };

  const executeWorkOrder = (bomId: string, batchQty: number) => {
    const bom = state.boms.find((b) => b.id === bomId);
    if (!bom || batchQty <= 0) return { ok: false, error: 'Resep BOM atau jumlah batch tidak valid.' };

    for (const ing of bom.ingredients) {
      const item = state.items.find((i) => i.id === ing.itemId);
      const needed = ing.qty * batchQty;
      if (!item || item.stock < needed) {
        return {
          ok: false,
          error: `Stok bahan baku ${ing.itemName} tidak cukup (butuh ${needed}, tersedia ${item?.stock ?? 0}).`,
        };
      }
    }

    const materialCost = bom.ingredients.reduce((s, ing) => s + ing.qty * ing.unitCost * batchQty, 0);
    const totalCost = materialCost + bom.overheadCost * batchQty;
    const outputTotalQty = bom.outputQty * batchQty;

    setState((prev) => {
      const woNo = `WO-${todayIso().replace(/-/g, '').slice(0, 6)}-${String(prev.workOrders.length + 4).padStart(3, '0')}`;
      const wo = {
        id: uid('WO'),
        woNo,
        date: todayIso(),
        bomId: bom.id,
        finishedItemName: bom.finishedItemName,
        batchQty,
        totalProductionCost: totalCost,
        status: 'Selesai' as const,
      };

      const updatedItems = prev.items.map((it) => {
        const ing = bom.ingredients.find((g) => g.itemId === it.id);
        if (ing) {
          return { ...it, stock: Number((it.stock - ing.qty * batchQty).toFixed(2)) };
        }
        if (it.id === bom.finishedItemId) {
          return { ...it, stock: it.stock + outputTotalQty };
        }
        return it;
      });

      const finishedItem = updatedItems.find((i) => i.id === bom.finishedItemId);
      const newMoves = [
        {
          id: uid('STK'),
          date: todayIso(),
          itemId: bom.finishedItemId,
          itemName: bom.finishedItemName,
          warehouseId: finishedItem?.warehouseId || 'WH-01',
          sourceModule: 'manufacturing' as ModuleId,
          referenceNo: woNo,
          type: 'Masuk' as const,
          qtyDelta: outputTotalQty,
          balanceAfter: finishedItem?.stock ?? outputTotalQty,
          unitCost: Math.round(totalCost / outputTotalQty),
          note: `Hasil produksi ${woNo} (${batchQty} batch)`,
        },
        ...prev.stockMovements,
      ];

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-${woNo}`,
        date: todayIso(),
        sourceModule: 'manufacturing',
        referenceNo: woNo,
        description: `Konversi produksi ${woNo}: ${outputTotalQty} ${bom.finishedItemName}`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Produksi',
        lines: [
          { accountCode: '1130', accountName: 'Persediaan Barang Jadi', debit: totalCost, credit: 0 },
          { accountCode: '1130', accountName: 'Pemakaian Bahan Baku Persediaan', debit: 0, credit: materialCost },
          { accountCode: '6102', accountName: 'Penyerapan Overhead Produksi', debit: 0, credit: bom.overheadCost * batchQty },
        ],
      });

      return {
        ...prev,
        workOrders: [wo, ...prev.workOrders],
        items: updatedItems,
        stockMovements: newMoves,
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'manufacturing',
          action: 'POST',
          entityName: woNo,
          summary: `Produksi ${woNo} selesai: +${outputTotalQty} unit ${bom.finishedItemName}.`,
        }),
      };
    });

    notify('success', 'Perintah Kerja Selesai', 'Bahan baku terpotong dan barang jadi masuk ke persediaan.');
    return { ok: true };
  };

  const addBudgetAllocation = (budget: Omit<BudgetAllocation, 'id' | 'realizedAmount'>) => {
    setState((prev) => ({
      ...prev,
      budgets: [{ ...budget, id: uid('BDG'), realizedAmount: 0 }, ...prev.budgets],
      auditLogs: appendAudit(prev, {
        moduleId: 'budgeting',
        action: 'CREATE',
        entityName: `${budget.coaCode} - ${budget.branchName}`,
        summary: `Menetapkan anggaran RAPBK ${budget.fiscalYear} Rp ${budget.annualBudget.toLocaleString('id-ID')}.`,
      }),
    }));
    notify('success', 'Plafon Anggaran RAPBK Disimpan');
  };

  const addInvestment = (inv: Omit<InvestmentPortfolio, 'id' | 'realizedReturn' | 'status'>) => {
    setState((prev) => ({
      ...prev,
      investments: [
        { ...inv, id: uid('INVST'), realizedReturn: 0, status: 'Aktif' },
        ...prev.investments,
      ],
      auditLogs: appendAudit(prev, {
        moduleId: 'investment',
        action: 'CREATE',
        entityName: inv.code,
        summary: `Penempatan investasi ${inv.name} senilai Rp ${inv.principalAmount.toLocaleString('id-ID')}.`,
      }),
    }));
    notify('success', 'Portofolio Investasi Ditambahkan');
  };

  const recordInvestmentYield = (
    investmentId: string,
    yieldAmount: number,
    cashAccountId: string
  ) => {
    if (yieldAmount <= 0) return;
    setState((prev) => {
      const inv = prev.investments.find((i) => i.id === investmentId);
      const ca = prev.cashAccounts.find((c) => c.id === cashAccountId);
      if (!inv || !ca) return prev;

      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-YLD-${inv.code}`,
        date: todayIso(),
        sourceModule: 'investment',
        referenceNo: inv.code,
        description: `Penerimaan bagi hasil / imbal hasil ${inv.name}`,
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Pengurus',
        lines: [
          { accountCode: ca.coaCode, accountName: ca.name, debit: yieldAmount, credit: 0 },
          { accountCode: '4102', accountName: 'Pendapatan Jasa & Hasil Investasi', debit: 0, credit: yieldAmount },
        ],
      });

      return {
        ...prev,
        investments: prev.investments.map((i) =>
          i.id === investmentId ? { ...i, realizedReturn: i.realizedReturn + yieldAmount } : i
        ),
        cashAccounts: prev.cashAccounts.map((c) =>
          c.id === cashAccountId ? { ...c, balance: c.balance + yieldAmount } : c
        ),
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'investment',
          action: 'POST',
          entityName: inv.code,
          summary: `Penerimaan imbal hasil ${inv.name} Rp ${yieldAmount.toLocaleString('id-ID')}.`,
        }),
      };
    });
    notify('success', 'Imbal Hasil Investasi Dicatat');
  };

  const upsertOpeningBalanceRow = (row: Omit<OpeningBalanceRow, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (row.id) {
        return {
          ...prev,
          openingBalances: prev.openingBalances.map((r) =>
            r.id === row.id ? { ...r, ...row, id: r.id } : r
          ),
        };
      }
      return {
        ...prev,
        openingBalances: [...prev.openingBalances, { ...row, id: uid('OB') }],
      };
    });
  };

  const deleteOpeningBalanceRow = (id: string) => {
    setState((prev) => ({
      ...prev,
      openingBalances: prev.openingBalances.filter((r) => r.id !== id),
    }));
  };

  const postOpeningBalanceMigration = () => {
    const lines = buildOpeningBalanceJournalLines(state.coa, state.openingBalances);
    const check = validateJournalBalance(lines);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }
    setState((prev) => {
      const journal = createAutoJournalEntry({
        id: uid('JRN'),
        entryNo: `JU-MIG-${todayIso().replace(/-/g, '')}`,
        date: prev.tenant.fiscalYearStart || todayIso(),
        sourceModule: 'migration',
        referenceNo: 'OPENING-BALANCE',
        description: 'Posting Saldo Awal Neraca (Migrasi Sistem)',
        createdBy: prev.users.find((u) => u.role === prev.activeRole)?.name || 'Admin',
        lines,
      });

      return {
        ...prev,
        migrationPosted: true,
        journals: [journal, ...prev.journals],
        coa: applyJournalToCoa(prev.coa, journal.lines),
        auditLogs: appendAudit(prev, {
          moduleId: 'migration',
          action: 'POST',
          entityName: 'OPENING-BALANCE',
          summary: `Eksekusi posting saldo awal migrasi sebesar Rp ${check.totalDebit.toLocaleString('id-ID')}.`,
        }),
      };
    });
    notify('success', 'Opening Balance Berhasil Diposting', 'Saldo awal resmi masuk ke Jurnal Umum & Neraca.');
    return { ok: true };
  };

  return (
    <ErpContext.Provider
      value={{
        state,
        activeModule,
        setActiveModule,
        hasPermission,
        notify,
        resetDemoData,
        isAuthenticated: authSession.authenticated,
        currentUserEmail: authSession.email,
        loginSession,
        logoutSession,
        registerCooperative,
        activateSubscription,
        setActiveRole,
        updateTenantProfile,
        addUser,
        toggleUserActive,
        toggleRolePermission,
        addMember,
        addPartner,
        addItem,
        addBranch,
        postManualJournal,
        addCoaAccount,
        createCashTransaction,
        toggleReconcileCashTx,
        createSalesInvoice,
        markInvoicePaid,
        createPurchaseOrder,
        checkoutPos,
        adjustInventoryStock,
        addFixedAsset,
        runMonthlyDepreciation,
        addSupplyItem,
        recordSupplyUsage,
        addEmployee,
        runPayroll,
        payTaxRecord,
        addBom,
        executeWorkOrder,
        addBudgetAllocation,
        addInvestment,
        recordInvestmentYield,
        upsertOpeningBalanceRow,
        deleteOpeningBalanceRow,
        postOpeningBalanceMigration,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ErpContext.Provider>
  );
};

export function useErp(): ErpContextValue {
  const ctx = useContext(ErpContext);
  if (!ctx) {
    throw new Error('useErp must be used inside ErpProvider');
  }
  return ctx;
}
