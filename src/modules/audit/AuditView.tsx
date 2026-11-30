import React from 'react';
import { Download } from 'lucide-react';
import {
  Button,
  DataTable,
  PageHeader,
  StatCard,
  formatDateTimeID,
} from '../../shared';
import { useErp } from '../../shared/services/erpStore';

export const AuditView: React.FC = () => {
  const { state, notify } = useErp();

  const handleExportCsv = () => {
    const header = 'Waktu,Aktor,Role,Modul,Aksi,Entitas,Ringkasan\n';
    const rows = state.auditLogs
      .map(
        (l) =>
          `"${l.timestamp}","${l.actorName}","${l.actorRole}","${l.moduleId}","${l.action}","${l.entityName}","${l.summary.replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `akpro-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('success', 'Ekspor Audit Trail Berhasil', 'File CSV telah diunduh.');
  };

  return (
    <div>
      <PageHeader
        moduleCode="16 · audit"
        title="Audit & Jejak Aktivitas (Audit Trail)"
        description="Catatan kronologis seluruh transaksi, perubahan konfigurasi RBAC, dan posting jurnal dari 17 modul untuk pengawasan Pengawas Koperasi."
        actions={
          <Button variant="outline" size="sm" icon={<Download size={15} />} onClick={handleExportCsv}>
            Ekspor CSV
          </Button>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard label="Total Jejak Aktivitas" value={`${state.auditLogs.length} Log`} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="Posting Jurnal & Transaksi"
            value={`${state.auditLogs.filter((l) => l.action === 'POST').length} Aktivitas`}
            tone="positive"
          />
        </div>
        <div className="col-12 col-md-4">
          <StatCard
            label="Perubahan Konfigurasi"
            value={`${state.auditLogs.filter((l) => l.action === 'CONFIG').length} Aktivitas`}
          />
        </div>
      </div>

      <DataTable
        data={state.auditLogs}
        keyExtractor={(l) => l.id}
        searchPlaceholder="Cari pengguna, modul, entitas, atau ringkasan..."
        searchFields={(l) => `${l.actorName} ${l.moduleId} ${l.action} ${l.entityName} ${l.summary}`}
        filterTabs={[
          { id: 'all', label: 'Semua' },
          { id: 'post', label: 'POST', predicate: (l) => l.action === 'POST' },
          { id: 'create', label: 'CREATE', predicate: (l) => l.action === 'CREATE' },
          { id: 'config', label: 'CONFIG', predicate: (l) => l.action === 'CONFIG' },
        ]}
        columns={[
          { key: 'ts', header: 'Timestamp', render: (l) => <span className="text-xs tabular-nums">{formatDateTimeID(l.timestamp)}</span> },
          {
            key: 'actor',
            header: 'Pengguna & Role',
            render: (l) => (
              <div>
                <div className="fw-medium text-sm">{l.actorName}</div>
                <div className="text-xs text-slate-500">{l.actorRole.toUpperCase()}</div>
              </div>
            ),
          },
          { key: 'mod', header: 'Modul', render: (l) => <span className="font-mono-tabular text-xs text-emerald-700 fw-semibold">{l.moduleId}</span> },
          { key: 'act', header: 'Aksi', render: (l) => <span className="text-xs fw-semibold text-slate-700">{l.action}</span> },
          { key: 'ent', header: 'Entitas', render: (l) => <span className="text-xs fw-medium">{l.entityName}</span> },
          { key: 'sum', header: 'Detail Aktivitas', render: (l) => <span className="text-xs text-slate-600">{l.summary}</span> },
        ]}
      />
    </div>
  );
};
