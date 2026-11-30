export type ModuleId =
  | 'dashboard'
  | 'platform'
  | 'master'
  | 'accounting'
  | 'cash_bank'
  | 'sales'
  | 'purchasing'
  | 'pos'
  | 'inventory'
  | 'fixed_assets'
  | 'supplies'
  | 'hrm'
  | 'tax'
  | 'manufacturing'
  | 'budgeting'
  | 'investment'
  | 'audit'
  | 'migration';

export type RoleKey = 'admin' | 'pengurus' | 'pengawas' | 'staff';

export type PermissionAction = 'view' | 'create' | 'edit' | 'approve';

export type ModulePermissionMap = Record<ModuleId, Record<PermissionAction, boolean>>;

export type RolePermissionMatrix = Record<RoleKey, ModulePermissionMap>;

export interface TenantProfile {
  id: string;
  code: string;
  name: string;
  legalEntity: string;
  npwp: string;
  address: string;
  phone: string;
  email: string;
  fiscalYearStart: string;
  planId: 'trial' | 'basic' | 'pro' | 'ultimate';
  planName: string;
  subscriptionStatus: 'Aktif' | 'Masa Tenggang' | 'Berakhir';
  validUntil: string;
  maxUsers: number;
  maxBranches: number;
}

export interface ErpUser {
  id: string;
  name: string;
  email: string;
  role: RoleKey;
  branchId: string;
  active: boolean;
  lastActiveAt: string;
}

export interface CooperativeBranch {
  id: string;
  code: string;
  name: string;
  type: 'Unit Simpan Pinjam' | 'Waserda / Ritel' | 'Unit Produksi' | 'Kantor Pusat';
  city: string;
  active: boolean;
}

export interface MasterMember {
  id: string;
  memberNo: string;
  name: string;
  nik: string;
  phone: string;
  joinDate: string;
  simpananPokok: number;
  simpananWajib: number;
  shuPoints: number;
  status: 'Aktif' | 'Nonaktif';
}

export interface MasterPartner {
  id: string;
  code: string;
  name: string;
  type: 'Pelanggan' | 'Pemasok' | 'Keduanya';
  npwp: string;
  phone: string;
  city: string;
  paymentTermDays: number;
}

export interface MasterItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: 'Sembako' | 'Produk Olahan' | 'Bahan Baku' | 'Perlengkapan' | 'Jasa';
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  warehouseId: string;
  taxable: boolean;
}

export interface MasterWarehouse {
  id: string;
  code: string;
  name: string;
  branchId: string;
  pic: string;
}

export type AccountType = 'Aset' | 'Kewajiban' | 'Ekuitas' | 'Pendapatan' | 'HPP' | 'Beban';

export interface ChartOfAccount {
  code: string;
  name: string;
  type: AccountType;
  normalBalance: 'Debit' | 'Kredit';
  balance: number;
  isHeader?: boolean;
}

export interface JournalLine {
  id: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  entryNo: string;
  date: string;
  sourceModule: ModuleId;
  referenceNo: string;
  description: string;
  status: 'Posted' | 'Draft';
  lines: JournalLine[];
  createdBy: string;
  createdAt: string;
}

export interface CashBankAccount {
  id: string;
  code: string;
  name: string;
  bankName: string;
  accountNumber: string;
  coaCode: string;
  balance: number;
}

export interface CashBankTransaction {
  id: string;
  txNo: string;
  date: string;
  type: 'Kas Masuk' | 'Kas Keluar' | 'Transfer';
  accountId: string;
  targetAccountId?: string;
  counterparty: string;
  contraCoaCode: string;
  amount: number;
  description: string;
  reconciled: boolean;
}

export interface SalesLine {
  itemId: string;
  itemName: string;
  qty: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
  lineTotal: number;
}

export interface SalesInvoice {
  id: string;
  invoiceNo: string;
  date: string;
  dueDate: string;
  partnerId: string;
  partnerName: string;
  branchId: string;
  paymentStatus: 'Lunas' | 'Belum Lunas' | 'Sebagian';
  subtotal: number;
  taxAmount: number;
  total: number;
  paidAmount: number;
  lines: SalesLine[];
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  date: string;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  status: 'Dipesan' | 'Diterima' | 'Lunas';
  subtotal: number;
  taxAmount: number;
  total: number;
  lines: SalesLine[];
}

export interface PosTransaction {
  id: string;
  receiptNo: string;
  date: string;
  cashierName: string;
  memberId?: string;
  memberName: string;
  paymentMethod: 'Tunai' | 'QRIS' | 'Transfer Bank' | 'Potong Simpanan';
  subtotal: number;
  discountTotal: number;
  taxAmount: number;
  total: number;
  amountTendered: number;
  changeAmount: number;
  items: SalesLine[];
}

export interface StockMovement {
  id: string;
  date: string;
  itemId: string;
  itemName: string;
  warehouseId: string;
  sourceModule: ModuleId;
  referenceNo: string;
  type: 'Masuk' | 'Keluar' | 'Penyesuaian';
  qtyDelta: number;
  balanceAfter: number;
  unitCost: number;
  note: string;
}

export interface FixedAsset {
  id: string;
  assetCode: string;
  name: string;
  category: 'Berwujud' | 'Tidak Berwujud';
  assetClass: string;
  acquisitionDate: string;
  acquisitionCost: number;
  usefulLifeMonths: number;
  residualValue: number;
  accumulatedDepreciation: number;
  method: 'Garis Lurus' | 'Saldo Menurun';
  coaAssetCode: string;
  coaAccumCode: string;
  coaExpenseCode: string;
  status: 'Aktif' | 'Dilepas';
}

export interface SupplyItem {
  id: string;
  code: string;
  name: string;
  category: 'ATK' | 'Kemasan' | 'Kebersihan' | 'Operasional Toko';
  unit: string;
  stock: number;
  minStock: number;
  unitCost: number;
}

export interface SupplyUsage {
  id: string;
  date: string;
  supplyId: string;
  supplyName: string;
  branchName: string;
  qty: number;
  totalCost: number;
  requestedBy: string;
}

export interface Employee {
  id: string;
  nip: string;
  name: string;
  position: string;
  department: string;
  status: 'Tetap' | 'Kontrak' | 'Pengurus';
  baseSalary: number;
  allowance: number;
  bpjsDeduction: number;
  ptkpStatus: 'TK/0' | 'K/0' | 'K/1' | 'K/2';
  bankAccount: string;
}

export interface PayrollRun {
  id: string;
  period: string;
  runDate: string;
  totalGross: number;
  totalPph21: number;
  totalBpjs: number;
  totalNet: number;
  employeeCount: number;
  status: 'Draft' | 'Dibayar';
}

export interface TaxRecord {
  id: string;
  date: string;
  period: string;
  taxType: 'PPN Keluaran' | 'PPN Masukan' | 'PPh 21' | 'PPh Final 0,5%' | 'PPh 23';
  sourceModule: ModuleId;
  referenceNo: string;
  dpp: number;
  taxAmount: number;
  status: 'Terhitung' | 'Disetor';
}

export interface BomItem {
  id: string;
  bomCode: string;
  finishedItemId: string;
  finishedItemName: string;
  outputQty: number;
  ingredients: {
    itemId: string;
    itemName: string;
    qty: number;
    unitCost: number;
  }[];
  overheadCost: number;
}

export interface WorkOrder {
  id: string;
  woNo: string;
  date: string;
  bomId: string;
  finishedItemName: string;
  batchQty: number;
  totalProductionCost: number;
  status: 'Direncanakan' | 'Selesai';
}

export interface BudgetAllocation {
  id: string;
  fiscalYear: string;
  branchId: string;
  branchName: string;
  coaCode: string;
  coaName: string;
  annualBudget: number;
  realizedAmount: number;
}

export interface InvestmentPortfolio {
  id: string;
  code: string;
  name: string;
  type: 'Deposito Bank' | 'SBN / Obligasi' | 'Kerjasama Usaha Anggota' | 'Penyertaan Modal';
  partnerName: string;
  startDate: string;
  maturityDate: string;
  principalAmount: number;
  expectedYieldPercent: number;
  realizedReturn: number;
  status: 'Aktif' | 'Jatuh Tempo' | 'Dicairkan';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: RoleKey;
  moduleId: ModuleId;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'POST' | 'APPROVE' | 'CONFIG';
  entityName: string;
  summary: string;
  beforeJson?: string;
  afterJson?: string;
}

export interface OpeningBalanceRow {
  id: string;
  coaCode: string;
  coaName: string;
  debit: number;
  credit: number;
  note: string;
}

export interface ErpDatabaseState {
  tenant: TenantProfile;
  users: ErpUser[];
  rolePermissions: RolePermissionMatrix;
  activeRole: RoleKey;
  branches: CooperativeBranch[];
  members: MasterMember[];
  partners: MasterPartner[];
  items: MasterItem[];
  warehouses: MasterWarehouse[];
  coa: ChartOfAccount[];
  journals: JournalEntry[];
  cashAccounts: CashBankAccount[];
  cashTransactions: CashBankTransaction[];
  salesInvoices: SalesInvoice[];
  purchaseOrders: PurchaseOrder[];
  posTransactions: PosTransaction[];
  stockMovements: StockMovement[];
  fixedAssets: FixedAsset[];
  supplies: SupplyItem[];
  supplyUsages: SupplyUsage[];
  employees: Employee[];
  payrollRuns: PayrollRun[];
  taxRecords: TaxRecord[];
  boms: BomItem[];
  workOrders: WorkOrder[];
  budgets: BudgetAllocation[];
  investments: InvestmentPortfolio[];
  auditLogs: AuditLogEntry[];
  openingBalances: OpeningBalanceRow[];
  migrationPosted: boolean;
}
