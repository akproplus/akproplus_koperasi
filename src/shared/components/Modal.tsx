import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: ModalSize;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const SIZE_CLASS: Record<ModalSize, string> = {
  sm: 'modal-sm',
  md: '',
  lg: 'modal-lg',
  xl: 'modal-xl',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal d-block akpro-modal-backdrop"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="akpro-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${SIZE_CLASS[size]}`}>
        <div className="modal-content border border-slate-200 rounded-xl shadow-lg bg-white">
          <div className="modal-header border-bottom border-slate-200 px-4 py-3 d-flex align-items-start justify-content-between">
            <div>
              <h2 id="akpro-modal-title" className="modal-title fs-6 fw-semibold text-slate-900 mb-0">
                {title}
              </h2>
              {subtitle && <p className="text-xs text-slate-500 mt-1 mb-0">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Tutup modal ${title}`}
              className="btn btn-sm btn-link text-slate-500 hover:text-slate-900 p-1 rounded-md border-0"
            >
              <X size={18} />
            </button>
          </div>
          <div className="modal-body px-4 py-3">{children}</div>
          {footer && (
            <div className="modal-footer border-top border-slate-200 px-4 py-3 bg-slate-50/70 rounded-b-xl d-flex justify-content-end gap-2">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
