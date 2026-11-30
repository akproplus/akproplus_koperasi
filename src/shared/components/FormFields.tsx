import React, { useEffect, useId, useState } from 'react';
import { formatLiveInputID, formatNumberID } from '../utils/numberFormat';

interface BaseFieldProps {
  label: string;
  id?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  className?: string;
}

export interface TextFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  id,
  error,
  helperText,
  required,
  className = '',
  ...rest
}) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={`mb-3 ${className}`}>
      <label htmlFor={fieldId} className="form-label text-xs fw-semibold text-slate-700 mb-1">
        {label}
        {required && <span className="text-danger ms-1">*</span>}
      </label>
      <input
        id={fieldId}
        required={required}
        className={`form-control form-control-sm text-sm rounded-lg border-slate-300 py-2 ${
          error ? 'is-invalid' : ''
        }`}
        {...rest}
      />
      {error && <div className="invalid-feedback d-block text-xs">{error}</div>}
      {!error && helperText && <div className="form-text text-xs text-slate-500">{helperText}</div>}
    </div>
  );
};

export interface DateFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'type' | 'className'> {}

export const DateField: React.FC<DateFieldProps> = ({
  label,
  id,
  error,
  helperText,
  required,
  className = '',
  ...rest
}) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={`mb-3 ${className}`}>
      <label htmlFor={fieldId} className="form-label text-xs fw-semibold text-slate-700 mb-1">
        {label}
        {required && <span className="text-danger ms-1">*</span>}
      </label>
      <input
        id={fieldId}
        type="date"
        required={required}
        className={`form-control form-control-sm text-sm rounded-lg border-slate-300 py-2 ${
          error ? 'is-invalid' : ''
        }`}
        {...rest}
      />
      {error && <div className="invalid-feedback d-block text-xs">{error}</div>}
      {!error && helperText && <div className="form-text text-xs text-slate-500">{helperText}</div>}
    </div>
  );
};

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps
  extends BaseFieldProps,
    Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'className'> {
  options: SelectOption[];
  placeholder?: string;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  id,
  error,
  helperText,
  required,
  options,
  placeholder,
  className = '',
  ...rest
}) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={`mb-3 ${className}`}>
      <label htmlFor={fieldId} className="form-label text-xs fw-semibold text-slate-700 mb-1">
        {label}
        {required && <span className="text-danger ms-1">*</span>}
      </label>
      <select
        id={fieldId}
        required={required}
        className={`form-select form-select-sm text-sm rounded-lg border-slate-300 py-2 ${
          error ? 'is-invalid' : ''
        }`}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <div className="invalid-feedback d-block text-xs">{error}</div>}
      {!error && helperText && <div className="form-text text-xs text-slate-500">{helperText}</div>}
    </div>
  );
};

export interface TextAreaFieldProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'> {}

export const TextAreaField: React.FC<TextAreaFieldProps> = ({
  label,
  id,
  error,
  helperText,
  required,
  className = '',
  rows = 3,
  ...rest
}) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={`mb-3 ${className}`}>
      <label htmlFor={fieldId} className="form-label text-xs fw-semibold text-slate-700 mb-1">
        {label}
        {required && <span className="text-danger ms-1">*</span>}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        className={`form-control form-control-sm text-sm rounded-lg border-slate-300 py-2 ${
          error ? 'is-invalid' : ''
        }`}
        {...rest}
      />
      {error && <div className="invalid-feedback d-block text-xs">{error}</div>}
      {!error && helperText && <div className="form-text text-xs text-slate-500">{helperText}</div>}
    </div>
  );
};

/**
 * NumberField standar Indonesia:
 * - Menggunakan pemisah ribuan titik (.) dan desimal koma (,)
 * - Menggunakan type="text" + inputMode="decimal" sehingga TIDAK PERNAH ada tombol naik/turun (spinner)
 * - Memblokir mouse wheel dan tombol panah atas/bawah agar nilai tidak berubah saat scroll
 */
export interface NumberFieldProps extends BaseFieldProps {
  value: number;
  onChange: (value: number) => void;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  maxDecimals?: number;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  compact?: boolean;
  ariaLabel?: string;
}

export const NumberField: React.FC<NumberFieldProps> = ({
  label,
  id,
  value,
  onChange,
  allowDecimal = false,
  allowNegative = false,
  maxDecimals = 2,
  prefix,
  suffix,
  placeholder = '0',
  error,
  helperText,
  required,
  disabled,
  readOnly,
  compact = false,
  className = '',
  ariaLabel,
}) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  const formatPropValue = (num: number) => {
    if (!Number.isFinite(num) || num === 0) return '0';
    return formatNumberID(num, allowDecimal ? undefined : 0);
  };

  const [displayText, setDisplayText] = useState<string>(() => formatPropValue(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setDisplayText(formatPropValue(value));
    }
  }, [value, isFocused, allowDecimal]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      setDisplayText('');
      onChange(0);
      return;
    }
    const { display, numericValue } = formatLiveInputID(raw, {
      allowDecimal,
      allowNegative,
      maxDecimals,
    });
    setDisplayText(display);
    onChange(numericValue);
  };

  const handleBlur = () => {
    setIsFocused(false);
    setDisplayText(formatPropValue(value));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    e.currentTarget.blur();
  };

  return (
    <div className={`${compact ? 'mb-0' : 'mb-3'} ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="form-label text-xs fw-semibold text-slate-700 mb-1">
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      <div className="input-group input-group-sm">
        {prefix && (
          <span className="input-group-text bg-slate-50 border-slate-300 text-slate-600 text-xs fw-medium">
            {prefix}
          </span>
        )}
        <input
          id={fieldId}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          aria-label={ariaLabel || label || 'Input angka'}
          value={displayText}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onWheel={handleWheel}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          className={`form-control form-control-sm text-end font-mono-tabular text-sm border-slate-300 ${
            compact ? 'py-1.5' : 'py-2'
          } ${!prefix ? 'rounded-start-lg' : ''} ${!suffix ? 'rounded-end-lg' : ''} ${
            error ? 'is-invalid' : ''
          }`}
        />
        {suffix && (
          <span className="input-group-text bg-slate-50 border-slate-300 text-slate-600 text-xs fw-medium">
            {suffix}
          </span>
        )}
      </div>
      {error && <div className="invalid-feedback d-block text-xs">{error}</div>}
      {!error && helperText && <div className="form-text text-xs text-slate-500">{helperText}</div>}
    </div>
  );
};

export interface CurrencyFieldProps extends Omit<NumberFieldProps, 'prefix'> {
  currencyPrefix?: string;
}

export const CurrencyField: React.FC<CurrencyFieldProps> = ({
  currencyPrefix = 'Rp',
  allowDecimal = false,
  ...rest
}) => {
  return <NumberField prefix={currencyPrefix} allowDecimal={allowDecimal} {...rest} />;
};
