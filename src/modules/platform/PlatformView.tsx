import React, { useEffect, useState } from 'react';
import { ShieldCheck, UserPlus, Building2, CreditCard } from 'lucide-react';
import {
  Button,
  DataTable,
  Modal,
  PageHeader,
  SelectField,
  StatCard,
  TextField,
  NumberField,
  formatDateID,
} from '../../shared';
import { SubscriptionCheckoutModal } from '../../shared/components/SubscriptionCheckoutModal';
import { useErp } from '../../shared/services/erpStore';
import { ALL_MODULE_IDS } from '../../shared/services/seedData';
import { SUBSCRIPTION_PLANS, SubscriptionPlanId } from '../../shared/services/subscriptionPlans';
import { ModuleId, PermissionAction, RoleKey } from '../../shared/types/erp';

const ROLES: { key: RoleKey; label: string; desc: string }[] = [
  { key: 'admin', label: 'Admin', desc: 'Kontrol penuh platform, konfigurasi tenant & seluruh modul' },
  { key: 'pengurus', label: 'Pengurus', desc: 'Persetujuan operasional, keuangan, SDM & investasi koperasi' },
  { key: 'pengawas', label: 'Pengawas', desc: 'Hak audit, telaah laporan keuangan & persetujuan kepatuhan' },
  { key: 'staff', label: 'Staff', desc: 'Operasional harian kasir, penjualan, pembelian & gudang' },
];

const ACTIONS: { key: PermissionAction; label: string }[] = [
  { key: 'view', label: 'Lihat' },
  { key: 'create', label: 'Buat' },
  { key: 'edit', label: 'Ubah' },
  { key: 'approve', label: 'Setujui' },
];

export const PlatformView: React.FC = () => {
  const {
    state,
    currentUserEmail,
    setActiveRole,
    updateTenantProfile,
    activateSubscription,
    addUser,
    toggleUserActive,
    toggleRolePermission,
    hasPermission,
  } = useErp();

  const [tab, setTab] = useState<'tenant' | 'users' | 'permissions'>('permissions');
  const [selectedRoleMatrix, setSelectedRoleMatrix] = useState<RoleKey>('staff');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [billingModalOpen, setBillingModalOpen] = useState(false);

  const [tenantForm, setTenantForm] = useState(state.tenant);
  useEffect(() => {
    setTenantForm(state.tenant);
  }, [state.tenant]);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'staff' as RoleKey,
    branchId: state.branches[0]?.id || 'BR-01',
  });

  const canEditPlatform = hasPermission('platform', 'edit');

  const handleSaveTenant = (e: React.FormEvent) => {
    e.preventDefault();
    updateTenantProfile(tenantForm);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name.trim() || !newUser.email.trim()) return;
    addUser({
      ...newUser,
      active: true,
    });
    setNewUser({ name: '', email: '', role: 'staff', branchId: state.branches[0]?.id || 'BR-01' });
    setUserModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        moduleCode="01 · platform"
        title="Manajemen Tenant, Langganan & Kuota Role"
        description="Pengaturan identitas badan hukum koperasi, paket langganan, kuota pengguna, dan matriks hak akses dinamis per modul."
        actions={
          <div className="d-flex align-items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<CreditCard size={15} />}
              disabled={!canEditPlatform}
              onClick={() => setBillingModalOpen(true)}
            >
              Bayar / Ubah Paket
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<UserPlus size={15} />}
              disabled={!canEditPlatform}
              onClick={() => setUserModalOpen(true)}
            >
              Tambah Pengguna
            </Button>
          </div>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Paket Langganan"
            value={state.tenant.planName}
            detail={`Status: ${state.tenant.subscriptionStatus} · s/d ${formatDateID(state.tenant.validUntil)}`}
            tone="positive"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Kuota Pengguna"
            value={`${state.users.length} / ${state.tenant.maxUsers}`}
            detail={`${state.users.filter((u) => u.active).length} akun aktif`}
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Kuota Unit Usaha"
            value={`${state.branches.length} / ${state.tenant.maxBranches}`}
            detail="Cabang & unit operasional"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            label="Simulasi Peran Aktif"
            value={state.activeRole.toUpperCase()}
            detail="Ubah peran di bawah untuk uji RBAC"
          />
        </div>
      </div>

      {/* Segmented View Tabs */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <div className="d-inline-flex p-1 bg-slate-100 rounded-lg gap-1">
          <button
            type="button"
            onClick={() => setTab('permissions')}
            className={`px-3 py-1.5 text-xs fw-semibold rounded-md border-0 whitespace-nowrap ${
              tab === 'permissions' ? 'bg-white text-emerald-800 shadow-xs' : 'bg-transparent text-slate-600'
            }`}
          >
            Matriks Permission Role
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`px-3 py-1.5 text-xs fw-semibold rounded-md border-0 whitespace-nowrap ${
              tab === 'users' ? 'bg-white text-emerald-800 shadow-xs' : 'bg-transparent text-slate-600'
            }`}
          >
            Pengguna & Kuota ({state.users.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('tenant')}
            className={`px-3 py-1.5 text-xs fw-semibold rounded-md border-0 whitespace-nowrap ${
              tab === 'tenant' ? 'bg-white text-emerald-800 shadow-xs' : 'bg-transparent text-slate-600'
            }`}
          >
            Profil Tenant & Langganan
          </button>
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="text-xs text-slate-500">Uji Tampilan Sebagai Role:</span>
          <div className="d-inline-flex p-1 bg-slate-100 rounded-lg gap-1">
            {ROLES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setActiveRole(r.key)}
                className={`px-2.5 py-1 text-xs fw-medium rounded-md border-0 whitespace-nowrap ${
                  state.activeRole === r.key
                    ? 'bg-emerald-700 text-white'
                    : 'bg-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'permissions' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-3 border-bottom border-slate-200 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2">
              <ShieldCheck size={18} className="text-emerald-700" />
              <div>
                <div className="text-sm fw-semibold text-slate-900">
                  Matriks Permission Dinamis — Role {selectedRoleMatrix.toUpperCase()}
                </div>
                <div className="text-xs text-slate-500">
                  {ROLES.find((r) => r.key === selectedRoleMatrix)?.desc}
                </div>
              </div>
            </div>
            <div className="d-inline-flex p-1 bg-slate-100 rounded-lg gap-1">
              {ROLES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setSelectedRoleMatrix(r.key)}
                  className={`px-3 py-1 text-xs fw-medium rounded-md border-0 whitespace-nowrap ${
                    selectedRoleMatrix === r.key
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'bg-transparent text-slate-600'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th className="px-3 py-2.5">Kode Modul</th>
                  {ACTIONS.map((a) => (
                    <th key={a.key} className="px-3 py-2.5 text-center">
                      {a.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ALL_MODULE_IDS.map((modId: ModuleId) => {
                  const perms = state.rolePermissions[selectedRoleMatrix][modId];
                  return (
                    <tr key={modId}>
                      <td className="px-3 py-2 fw-medium text-slate-800 font-mono-tabular text-xs">
                        {modId}
                      </td>
                      {ACTIONS.map((act) => {
                        const checked = Boolean(perms?.[act.key]);
                        return (
                          <td key={act.key} className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              className="form-check-input border-slate-300 cursor-pointer"
                              checked={checked}
                              disabled={!canEditPlatform || (selectedRoleMatrix === 'admin' && modId === 'platform')}
                              aria-label={`${selectedRoleMatrix} ${modId} ${act.label}`}
                              onChange={() => toggleRolePermission(selectedRoleMatrix, modId, act.key)}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <DataTable
          data={state.users}
          keyExtractor={(u) => u.id}
          searchPlaceholder="Cari nama atau email pengguna..."
          searchFields={(u) => `${u.name} ${u.email} ${u.role}`}
          columns={[
            {
              key: 'name',
              header: 'Nama & Email',
              render: (u) => (
                <div>
                  <div className="fw-semibold text-slate-900">{u.name}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </div>
              ),
            },
            {
              key: 'role',
              header: 'Role',
              render: (u) => <span className="text-xs fw-semibold text-emerald-700">{u.role.toUpperCase()}</span>,
            },
            {
              key: 'branch',
              header: 'Unit Usaha',
              render: (u) => (
                <span className="text-xs text-slate-600">
                  {state.branches.find((b) => b.id === u.branchId)?.name || u.branchId}
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (u) => (
                <span className={`text-xs fw-medium ${u.active ? 'text-emerald-700' : 'text-slate-400'}`}>
                  {u.active ? 'Aktif' : 'Nonaktif'}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Aksi',
              align: 'right',
              render: (u) => (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canEditPlatform}
                  onClick={() => toggleUserActive(u.id)}
                >
                  {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                </Button>
              ),
            },
          ]}
        />
      )}

      {tab === 'tenant' && (
        <form onSubmit={handleSaveTenant} className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-slate-200">
            <Building2 size={18} className="text-emerald-700" />
            <h2 className="fs-6 fw-semibold mb-0">Identitas Koperasi & Parameter Langganan</h2>
          </div>
          <div className="row g-3">
            <div className="col-md-6">
              <TextField
                label="Nama Koperasi"
                value={tenantForm.name}
                onChange={(e) => setTenantForm({ ...tenantForm, name: e.target.value })}
                required
              />
            </div>
            <div className="col-md-3">
              <TextField
                label="Kode Tenant"
                value={tenantForm.code}
                onChange={(e) => setTenantForm({ ...tenantForm, code: e.target.value })}
                required
              />
            </div>
            <div className="col-md-3">
              <SelectField
                label="Paket Langganan"
                value={tenantForm.planId}
                onChange={(e) => {
                  const val = e.target.value as SubscriptionPlanId;
                  const spec = SUBSCRIPTION_PLANS.find((p) => p.id === val) ?? SUBSCRIPTION_PLANS[2];
                  setTenantForm({
                    ...tenantForm,
                    planId: val,
                    planName: spec.name,
                    maxUsers: spec.maxUsers,
                    maxBranches: spec.maxBranches,
                  });
                }}
                options={SUBSCRIPTION_PLANS.map((p) => ({
                  value: p.id,
                  label: `${p.name.replace('AKPRO+ ', '')} (Maks ${p.maxUsers} User)`,
                }))}
              />
            </div>
            <div className="col-md-6">
              <TextField
                label="Nomor Badan Hukum"
                value={tenantForm.legalEntity}
                onChange={(e) => setTenantForm({ ...tenantForm, legalEntity: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <TextField
                label="NPWP Koperasi"
                value={tenantForm.npwp}
                onChange={(e) => setTenantForm({ ...tenantForm, npwp: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <NumberField
                label="Kuota Maksimal Pengguna"
                value={tenantForm.maxUsers}
                onChange={(v) => setTenantForm({ ...tenantForm, maxUsers: v })}
              />
            </div>
            <div className="col-12">
              <TextField
                label="Alamat Kantor Pusat"
                value={tenantForm.address}
                onChange={(e) => setTenantForm({ ...tenantForm, address: e.target.value })}
              />
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <Button
              type="button"
              variant="outline"
              icon={<CreditCard size={15} />}
              disabled={!canEditPlatform}
              onClick={() => setBillingModalOpen(true)}
            >
              Perpanjang / Bayar Langganan
            </Button>
            <Button type="submit" variant="primary" disabled={!canEditPlatform}>
              Simpan Perubahan Tenant
            </Button>
          </div>
        </form>
      )}

      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Tambah Pengguna Baru"
        subtitle={`Kuota terpakai ${state.users.length} dari ${state.tenant.maxUsers} pengguna`}
      >
        <form onSubmit={handleCreateUser}>
          <TextField
            label="Nama Lengkap"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            required
          />
          <TextField
            label="Email"
            type="email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            required
          />
          <SelectField
            label="Peran (Role)"
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value as RoleKey })}
            options={ROLES.map((r) => ({ value: r.key, label: r.label }))}
          />
          <SelectField
            label="Unit Usaha / Cabang"
            value={newUser.branchId}
            onChange={(e) => setNewUser({ ...newUser, branchId: e.target.value })}
            options={state.branches.map((b) => ({ value: b.id, label: b.name }))}
          />
          <div className="d-flex justify-content-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setUserModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary">
              Simpan Pengguna
            </Button>
          </div>
        </form>
      </Modal>

      <SubscriptionCheckoutModal
        isOpen={billingModalOpen}
        onClose={() => setBillingModalOpen(false)}
        initialPlanId={state.tenant.planId}
        initialCycle="annual"
        cooperativeName={state.tenant.name}
        customerEmail={currentUserEmail || state.tenant.email}
        onConfirmPayment={async (params) => {
          await activateSubscription(params);
        }}
      />
    </div>
  );
};
