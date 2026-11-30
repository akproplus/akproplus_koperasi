import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { EmptyState } from './EmptyState';

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  width?: string;
}

export interface FilterTab {
  id: string;
  label: string;
  predicate?: (row: any) => boolean;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataColumn<T>[];
  keyExtractor: (row: T) => string;
  searchPlaceholder?: string;
  searchFields?: (row: T) => string;
  filterTabs?: FilterTab[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  toolbarRight?: React.ReactNode;
  pageSize?: number;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  searchPlaceholder = 'Cari data...',
  searchFields,
  filterTabs,
  emptyTitle = 'Belum ada data',
  emptyDescription = 'Tambahkan data baru untuk mulai mencatat transaksi pada modul ini.',
  emptyActionLabel,
  onEmptyAction,
  toolbarRight,
  pageSize = 10,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>(filterTabs?.[0]?.id ?? 'all');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tabObj = filterTabs?.find((t) => t.id === activeTab);
    return data.filter((row) => {
      if (tabObj?.predicate && !tabObj.predicate(row)) return false;
      if (!q) return true;
      if (searchFields) {
        return searchFields(row).toLowerCase().includes(q);
      }
      return JSON.stringify(row).toLowerCase().includes(q);
    });
  }, [data, query, activeTab, filterTabs, searchFields]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {(searchFields || filterTabs || toolbarRight) && (
        <div className="p-3 border-bottom border-slate-200 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-white">
          <div className="d-flex flex-wrap align-items-center gap-2">
            {filterTabs && filterTabs.length > 0 && (
              <div className="d-inline-flex align-items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {filterTabs.map((tab) => {
                  const isActive = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        setPage(1);
                      }}
                      className={`px-3 py-1.5 text-xs fw-medium rounded-md border-0 whitespace-nowrap shrink-0 transition-colors ${
                        isActive
                          ? 'bg-white text-emerald-800 shadow-xs'
                          : 'bg-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}
            {searchFields && (
              <div className="position-relative" style={{ minWidth: 230 }}>
                <Search
                  size={15}
                  className="position-absolute text-slate-400"
                  style={{ left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="form-control form-control-sm ps-4 border-slate-300 rounded-lg text-sm py-1.5"
                  style={{ paddingLeft: '2rem' }}
                />
              </div>
            )}
          </div>
          {toolbarRight && <div className="d-flex align-items-center gap-2">{toolbarRight}</div>}
        </div>
      )}

      {pageItems.length === 0 ? (
        <div className="p-5">
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            actionLabel={emptyActionLabel}
            onAction={onEmptyAction}
          />
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    style={col.width ? { width: col.width } : undefined}
                    className={`px-3 py-2.5 ${
                      col.align === 'right'
                        ? 'text-end'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-start'
                    }`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((row) => (
                <tr key={keyExtractor(row)}>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2.5 ${
                        col.align === 'right'
                          ? 'text-end font-mono-tabular'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-start'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > pageSize && (
        <div className="px-3 py-2.5 border-top border-slate-200 bg-slate-50/50 d-flex align-items-center justify-content-between text-xs text-slate-600">
          <span className="tabular-nums">
            Menampilkan {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} dari{' '}
            {filtered.length} baris
          </span>
          <div className="d-flex align-items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn btn-sm btn-akpro-outline py-1 px-2.5 text-xs"
            >
              Sebelumnya
            </button>
            <span className="px-2 tabular-nums">
              Hal {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn btn-sm btn-akpro-outline py-1 px-2.5 text-xs"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
