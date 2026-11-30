import React, { useMemo, useState } from 'react';
import { Menu, X, Lock, RotateCcw, LogOut } from 'lucide-react';
import { BrandLogo, Button } from '../shared';
import { useErp } from '../shared/services/erpStore';
import { MODULE_MANIFESTS, ModuleGroup } from '../modules/registry';
import { RoleKey } from '../shared/types/erp';

const GROUP_ORDER: ModuleGroup[] = [
  'Utama',
  'Fondasi & Master',
  'Keuangan & Akuntansi',
  'Niaga & Operasional',
  'Aset, SDM & Produksi',
  'Tata Kelola & Migrasi',
];

export const ErpShell: React.FC = () => {
  const { state, activeModule, setActiveModule, setActiveRole, hasPermission, resetDemoData, logoutSession } =
    useErp();
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentManifest =
    MODULE_MANIFESTS.find((m) => m.id === activeModule) || MODULE_MANIFESTS[0];
  const ActiveComponent = currentManifest.Component;
  const isAllowed = hasPermission(activeModule, 'view');

  const groupedModules = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    return GROUP_ORDER.map((group) => ({
      group,
      items: MODULE_MANIFESTS.filter(
        (m) =>
          m.group === group &&
          (!q ||
            m.label.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q) ||
            m.shortDesc.toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [sidebarQuery]);

  const handleSelectModule = (id: typeof activeModule) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="d-flex flex-column h-100 bg-white border-end border-slate-200">
      <div className="px-3.5 py-3 border-bottom border-slate-200 d-flex align-items-center justify-content-between">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleSelectModule('dashboard');
          }}
          className="text-decoration-none d-inline-flex align-items-center"
        >
          <BrandLogo variant="logo" height={30} />
        </a>
        <button
          type="button"
          className="btn btn-sm btn-link text-slate-500 d-lg-none p-1"
          aria-label="Tutup menu navigasi"
          onClick={() => setMobileMenuOpen(false)}
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-3 border-bottom border-slate-100">
        <input
          type="text"
          value={sidebarQuery}
          onChange={(e) => setSidebarQuery(e.target.value)}
          placeholder="Cari 17 modul..."
          aria-label="Filter daftar modul"
          className="form-control form-control-sm rounded-lg border-slate-300 text-xs py-1.5"
        />
      </div>

      <nav className="flex-grow-1 overflow-y-auto px-2.5 py-2" aria-label="Navigasi Modul ERP">
        {groupedModules.map((section) => (
          <div key={section.group} className="mb-3">
            <div className="px-2 py-1 text-xs fw-semibold text-slate-400">
              {section.group}
            </div>
            <div className="d-flex flex-column gap-0.5">
              {section.items.map((mod) => {
                const Icon = mod.icon;
                const active = mod.id === activeModule;
                const allowed = hasPermission(mod.id, 'view');

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleSelectModule(mod.id)}
                    className={`w-100 text-start px-2.5 py-2 rounded-lg border-0 d-flex align-items-center justify-content-between gap-2 transition-colors ${
                      active
                        ? 'bg-emerald-700 text-white fw-semibold'
                        : allowed
                        ? 'bg-transparent text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
                        : 'bg-transparent text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <span className="d-inline-flex align-items-center gap-2 min-w-0">
                      <Icon size={15} className="shrink-0" />
                      <span className="text-xs text-truncate">{mod.label}</span>
                    </span>
                    {!allowed && <Lock size={12} className="shrink-0 opacity-75" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-top border-slate-200 bg-slate-50/70">
        <div className="text-xs fw-semibold text-slate-800 text-truncate">{state.tenant.name}</div>
        <div className="text-xs text-slate-500 mt-0.5">
          {state.tenant.code} · {state.tenant.planName}
        </div>
      </div>
    </div>
  );

  return (
    <div className="d-flex min-vh-100 bg-[#f8faf9]">
      {/* Desktop Sidebar */}
      <aside
        className="d-none d-lg-block shrink-0 position-sticky top-0 vh-100"
        style={{ width: 264 }}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-lg-none"
          style={{ zIndex: 1060, backgroundColor: 'rgba(15, 23, 42, 0.4)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div style={{ width: 272, height: '100%' }}>{renderSidebarContent()}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <header className="bg-white border-bottom border-slate-200 px-3 px-md-4 py-2.5 d-flex align-items-center justify-content-between gap-3 position-sticky top-0" style={{ zIndex: 1020 }}>
          <div className="d-flex align-items-center gap-2 min-w-0">
            <button
              type="button"
              className="btn btn-sm btn-akpro-outline d-lg-none p-1.5"
              aria-label="Buka menu modul"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div className="text-xs text-slate-500 d-flex align-items-center gap-1.5 text-truncate">
              <span className="fw-semibold text-emerald-800 whitespace-nowrap">AKPRO+</span>
              <span aria-hidden="true">/</span>
              <span className="d-none d-sm-inline whitespace-nowrap">{currentManifest.group}</span>
              <span className="d-none d-sm-inline" aria-hidden="true">/</span>
              <span className="fw-semibold text-slate-900 text-truncate">{currentManifest.label}</span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 shrink-0">
            <label htmlFor="header-role-select" className="text-xs text-slate-500 d-none d-md-inline mb-0 whitespace-nowrap">
              Peran:
            </label>
            <select
              id="header-role-select"
              aria-label="Pilih peran aktif"
              value={state.activeRole}
              onChange={(e) => setActiveRole(e.target.value as RoleKey)}
              className="form-select form-select-sm border-slate-300 rounded-lg text-xs fw-medium py-1.5"
              style={{ width: 'auto' }}
            >
              <option value="admin">Admin</option>
              <option value="pengurus">Pengurus</option>
              <option value="pengawas">Pengawas</option>
              <option value="staff">Staff</option>
            </select>
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw size={13} />}
              onClick={resetDemoData}
              title="Kembalikan data mockup ke kondisi awal"
            >
              Reset Demo
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<LogOut size={13} />}
              onClick={logoutSession}
              title="Keluar ke halaman Masuk & Daftar"
            >
              Keluar
            </Button>
          </div>
        </header>

        <main className="flex-grow-1 p-3 p-md-4 mx-auto w-100" style={{ maxWidth: 1320 }}>
          {!isAllowed ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5 text-center my-4">
              <div className="d-inline-flex align-items-center justify-content-center w-12 h-12 rounded-xl bg-slate-100 text-slate-600 mb-3">
                <Lock size={22} />
              </div>
              <h2 className="fs-5 fw-bold text-slate-900 mb-1">Akses Modul Dibatasi</h2>
              <p className="text-sm text-slate-600 mb-3 mx-auto" style={{ maxWidth: 460 }}>
                Peran aktif <strong>{state.activeRole.toUpperCase()}</strong> tidak memiliki izin melihat modul{' '}
                <strong>{currentManifest.label}</strong>. Ubah peran di pojok kanan atas atau atur matriks izin di modul Platform.
              </p>
              <div className="d-flex justify-content-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setActiveModule('dashboard')}>
                  Kembali ke Ringkasan
                </Button>
                <Button variant="primary" size="sm" onClick={() => setActiveRole('admin')}>
                  Beralih ke Admin
                </Button>
              </div>
            </div>
          ) : (
            <ActiveComponent />
          )}
        </main>
      </div>
    </div>
  );
};
