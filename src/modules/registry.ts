import React from 'react';
import {
  LayoutDashboard,
  Shield,
  Database,
  BookOpen,
  Landmark,
  TrendingUp,
  ShoppingCart,
  MonitorSmartphone,
  Boxes,
  Building,
  Package,
  Users,
  Receipt,
  Factory,
  PieChart,
  Handshake,
  History,
  UploadCloud,
} from 'lucide-react';
import { ModuleId } from '../shared/types/erp';
import { DashboardView } from './dashboard';
import { PlatformView } from './platform';
import { MasterView } from './master';
import { AccountingView } from './accounting';
import { CashBankView } from './cash_bank';
import { SalesView } from './sales';
import { PurchasingView } from './purchasing';
import { PosView } from './pos';
import { InventoryView } from './inventory';
import { FixedAssetsView } from './fixed_assets';
import { SuppliesView } from './supplies';
import { HrmView } from './hrm';
import { TaxView } from './tax';
import { ManufacturingView } from './manufacturing';
import { BudgetingView } from './budgeting';
import { InvestmentView } from './investment';
import { AuditView } from './audit';
import { MigrationView } from './migration';

export type ModuleGroup =
  | 'Utama'
  | 'Fondasi & Master'
  | 'Keuangan & Akuntansi'
  | 'Niaga & Operasional'
  | 'Aset, SDM & Produksi'
  | 'Tata Kelola & Migrasi';

export interface ModuleManifest {
  id: ModuleId;
  orderLabel: string;
  label: string;
  group: ModuleGroup;
  shortDesc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  Component: React.FC;
}

export const MODULE_MANIFESTS: ModuleManifest[] = [
  {
    id: 'dashboard',
    orderLabel: '00',
    label: 'Ringkasan Eksekutif',
    group: 'Utama',
    shortDesc: 'Ikhtisar SHU, kas, stok & navigasi modul',
    icon: LayoutDashboard,
    Component: DashboardView,
  },
  {
    id: 'platform',
    orderLabel: '01',
    label: 'Platform & RBAC',
    group: 'Fondasi & Master',
    shortDesc: 'Tenant, langganan, kuota user & permission',
    icon: Shield,
    Component: PlatformView,
  },
  {
    id: 'master',
    orderLabel: '02',
    label: 'Data Master',
    group: 'Fondasi & Master',
    shortDesc: 'Anggota, pelanggan, pemasok, item & unit usaha',
    icon: Database,
    Component: MasterView,
  },
  {
    id: 'accounting',
    orderLabel: '03',
    label: 'Akuntansi & SHU',
    group: 'Keuangan & Akuntansi',
    shortDesc: 'COA, jurnal otomatis, SHU & neraca',
    icon: BookOpen,
    Component: AccountingView,
  },
  {
    id: 'cash_bank',
    orderLabel: '04',
    label: 'Kas & Bank',
    group: 'Keuangan & Akuntansi',
    shortDesc: 'Rekening kas/bank, transfer & rekonsiliasi',
    icon: Landmark,
    Component: CashBankView,
  },
  {
    id: 'sales',
    orderLabel: '05',
    label: 'Penjualan',
    group: 'Niaga & Operasional',
    shortDesc: 'Faktur penjualan, piutang & pelunasan',
    icon: TrendingUp,
    Component: SalesView,
  },
  {
    id: 'purchasing',
    orderLabel: '06',
    label: 'Pembelian',
    group: 'Niaga & Operasional',
    shortDesc: 'Purchase Order, penerimaan & PPN masukan',
    icon: ShoppingCart,
    Component: PurchasingView,
  },
  {
    id: 'pos',
    orderLabel: '07',
    label: 'PoS / Kasir',
    group: 'Niaga & Operasional',
    shortDesc: 'Kasir waserda, poin SHU anggota & struk',
    icon: MonitorSmartphone,
    Component: PosView,
  },
  {
    id: 'inventory',
    orderLabel: '08',
    label: 'Persediaan',
    group: 'Niaga & Operasional',
    shortDesc: 'Valuasi stok, kartu mutasi & opname',
    icon: Boxes,
    Component: InventoryView,
  },
  {
    id: 'fixed_assets',
    orderLabel: '09',
    label: 'Aset Tetap',
    group: 'Aset, SDM & Produksi',
    shortDesc: 'Aset berwujud/tak berwujud & penyusutan',
    icon: Building,
    Component: FixedAssetsView,
  },
  {
    id: 'supplies',
    orderLabel: '10',
    label: 'Perlengkapan',
    group: 'Aset, SDM & Produksi',
    shortDesc: 'ATK, kemasan & pemakaian unit usaha',
    icon: Package,
    Component: SuppliesView,
  },
  {
    id: 'hrm',
    orderLabel: '11',
    label: 'Manajemen SDM',
    group: 'Aset, SDM & Produksi',
    shortDesc: 'Karyawan, pengurus & payroll PPh 21/BPJS',
    icon: Users,
    Component: HrmView,
  },
  {
    id: 'tax',
    orderLabel: '12',
    label: 'Manajemen Pajak',
    group: 'Keuangan & Akuntansi',
    shortDesc: 'PPN masukan/keluaran, PPh 21 & setor pajak',
    icon: Receipt,
    Component: TaxView,
  },
  {
    id: 'manufacturing',
    orderLabel: '13',
    label: 'Manufaktur',
    group: 'Aset, SDM & Produksi',
    shortDesc: 'Resep BOM & Work Order produksi pangan',
    icon: Factory,
    Component: ManufacturingView,
  },
  {
    id: 'budgeting',
    orderLabel: '14',
    label: 'Anggaran (RAPBK)',
    group: 'Keuangan & Akuntansi',
    shortDesc: 'Plafon anggaran vs realisasi beban',
    icon: PieChart,
    Component: BudgetingView,
  },
  {
    id: 'investment',
    orderLabel: '15',
    label: 'Investasi & Mitra',
    group: 'Tata Kelola & Migrasi',
    shortDesc: 'Deposito, kemitraan usaha & bagi hasil',
    icon: Handshake,
    Component: InvestmentView,
  },
  {
    id: 'audit',
    orderLabel: '16',
    label: 'Audit Trail',
    group: 'Tata Kelola & Migrasi',
    shortDesc: 'Jejak aktivitas lintas modul & ekspor CSV',
    icon: History,
    Component: AuditView,
  },
  {
    id: 'migration',
    orderLabel: '17',
    label: 'Migrasi & Saldo Awal',
    group: 'Tata Kelola & Migrasi',
    shortDesc: 'Opening balance neraca & validasi cut-off',
    icon: UploadCloud,
    Component: MigrationView,
  },
];
