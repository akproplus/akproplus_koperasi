import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-akpro-primary shadow-xs',
  secondary: 'btn-akpro-secondary',
  outline: 'btn-akpro-outline',
  danger: 'btn-danger text-white',
  ghost: 'btn-link text-decoration-none text-slate-700 hover:bg-slate-100',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'btn-sm px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'btn-lg px-5 py-2.5 text-base',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  fullWidth = false,
  className = '',
  disabled,
  children,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`btn d-inline-flex align-items-center justify-content-center gap-2 fw-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
        VARIANT_CLASS[variant]
      } ${SIZE_CLASS[size]} ${fullWidth ? 'w-100' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <span
          className="spinner-border spinner-border-sm"
          role="status"
          aria-hidden="true"
        />
      ) : (
        icon && <span className="d-inline-flex align-items-center">{icon}</span>
      )}
      {children && <span>{children}</span>}
    </button>
  );
};
