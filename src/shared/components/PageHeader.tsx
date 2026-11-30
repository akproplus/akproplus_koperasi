import React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: string;
  moduleCode?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  moduleCode,
  actions,
}) => {
  return (
    <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4 pb-3 border-bottom border-slate-200">
      <div>
        {moduleCode && (
          <div className="text-xs fw-medium text-emerald-700 mb-1">
            Modul {moduleCode}
          </div>
        )}
        <h1 className="fs-4 fw-bold text-slate-900 mb-0 tracking-tight">{title}</h1>
        {description && <p className="text-sm text-slate-600 mt-1 mb-0">{description}</p>}
      </div>
      {actions && (
        <div className="d-flex flex-wrap align-items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};
