/**
 * Utilitas format angka, mata uang, persentase, dan tanggal standar Indonesia.
 * Pemisah ribuan: titik (.)
 * Pemisah desimal: koma (,)
 */

export function formatNumberID(
  value: number | string | null | undefined,
  decimals = 0
): string {
  const num = typeof value === 'string' ? parseNumberID(value) : Number(value ?? 0);
  if (!Number.isFinite(num)) return '0';

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: Math.max(decimals, 2),
  }).format(num);
}

export function formatNumberFixedID(
  value: number | null | undefined,
  decimals = 2
): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0';

  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatRupiah(
  value: number | string | null | undefined,
  decimals = 0
): string {
  const num = typeof value === 'string' ? parseNumberID(value) : Number(value ?? 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  const sign = num < 0 ? '-' : '';
  const absFormatted = formatNumberID(Math.abs(num), decimals);
  return `${sign}Rp ${absFormatted}`;
}

export function formatPercentID(value: number | null | undefined, decimals = 1): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0%';
  return `${formatNumberID(num, decimals)}%`;
}

export function parseNumberID(raw: string | number | null | undefined): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (!raw) return 0;

  const cleaned = raw
    .toString()
    .trim()
    .replace(/Rp/gi, '')
    .replace(/\s+/g, '')
    // Remove thousand separator dots
    .replace(/\./g, '')
    // Replace Indonesian decimal comma with standard dot
    .replace(/,/g, '.');

  if (cleaned === '' || cleaned === '-' || cleaned === '.') return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Memformat input string pengguna saat mengetik angka format Indonesia:
 * - Hanya mengizinkan digit, tanda minus di awal (jika allowNegative), dan satu koma desimal.
 * - Otomatis menyisipkan titik ribuan pada bagian bulat.
 */
export function formatLiveInputID(
  rawInput: string,
  options: { allowDecimal?: boolean; allowNegative?: boolean; maxDecimals?: number } = {}
): { display: string; numericValue: number } {
  const { allowDecimal = true, allowNegative = false, maxDecimals = 2 } = options;

  let text = rawInput.replace(/[^\d,\-]/g, '');

  // Handle negative sign only at index 0
  let isNegative = false;
  if (allowNegative && text.startsWith('-')) {
    isNegative = true;
  }
  text = text.replace(/-/g, '');

  // Handle decimal comma
  const commaIdx = text.indexOf(',');
  let intPart = commaIdx >= 0 ? text.slice(0, commaIdx) : text;
  let decPart = commaIdx >= 0 && allowDecimal ? text.slice(commaIdx + 1).replace(/,/g, '') : '';

  if (maxDecimals >= 0 && decPart.length > maxDecimals) {
    decPart = decPart.slice(0, maxDecimals);
  }

  // Strip leading zeros on integer part unless single "0"
  intPart = intPart.replace(/^0+(?=\d)/, '');

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const hasTrailingComma = allowDecimal && commaIdx >= 0;

  let display = isNegative ? '-' : '';
  if (formattedInt === '' && hasTrailingComma) {
    display += `0,${decPart}`;
  } else if (hasTrailingComma) {
    display += `${formattedInt},${decPart}`;
  } else {
    display += formattedInt;
  }

  const numericValue = parseNumberID(display);
  return { display, numericValue };
}

export function formatDateID(isoDate: string | Date | null | undefined): string {
  if (!isoDate) return '-';
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return String(isoDate);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeID(isoDate: string | Date | null | undefined): string {
  if (!isoDate) return '-';
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return String(isoDate);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
