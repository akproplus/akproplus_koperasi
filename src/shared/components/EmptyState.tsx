import React from 'react';
import { FolderOpen } from 'lucide-react';
import { Button } from './Button';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="text-center py-4 px-3">
      <div className="d-inline-flex align-items-center justify-content-center w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 mb-3">
        <FolderOpen size={22} />
      </div>
      <h3 className="fs-6 fw-semibold text-slate-900 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 mb-3 mx-auto" style={{ maxWidth: 420 }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
