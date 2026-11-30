import React, { useState } from 'react';

export const AKPRO_LOGO_URL = '/assets/akpro-logo.png';
export const AKPRO_ICON_URL = '/assets/akproplus-tab.png';

interface BrandLogoProps {
  variant?: 'logo' | 'icon';
  className?: string;
  height?: number;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'logo',
  className = '',
  height = 32,
}) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        className={`d-inline-flex align-items-center gap-2 select-none ${className}`}
        style={{ height }}
      >
        <svg
          width={height}
          height={height}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect width="36" height="36" rx="8" fill="#15803D" />
          <path
            d="M11 25L18 9L25 25M13.8 19.5H22.2"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {variant === 'logo' && (
          <span className="fw-bold tracking-tight text-slate-900 fs-5 whitespace-nowrap">
            AKPRO<span className="text-emerald-700">+</span>
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={variant === 'logo' ? AKPRO_LOGO_URL : AKPRO_ICON_URL}
      alt="AKPRO+ Cooperative ERP"
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      style={{ height, width: 'auto', objectFit: 'contain' }}
      className={`d-inline-block shrink-0 ${className}`}
    />
  );
};
