import React from 'react';

export interface StatCardProps {
  label: string;
  value: string;
  detail?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
}

const TONE_TEXT: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'text-slate-900',
  positive: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-red-700',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  detail,
  tone = 'neutral',
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 h-100">
      <div className="text-xs fw-medium text-slate-500 mb-1">{label}</div>
      <div className={`fs-5 fw-bold font-mono-tabular mb-1 ${TONE_TEXT[tone]}`}>
        {value}
      </div>
      {detail && <div className="text-xs text-slate-500">{detail}</div>}
    </div>
  );
};
