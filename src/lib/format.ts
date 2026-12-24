const arabicNumber = new Intl.NumberFormat('ar-EG');

/** 10248385 → ١٠٬٢٤٨٬٣٨٥ */
export function num(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const n = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(n) ? arabicNumber.format(n) : '—';
}

/** Short Arabic form: 10248385 → ١٠٫٢ مليون */
export function compact(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value >= 1_000_000) return `${arabicNumber.format(Number((value / 1_000_000).toFixed(1)))} مليون`;
  if (value >= 1_000) return `${arabicNumber.format(Math.round(value / 1_000))} ألف`;
  return arabicNumber.format(value);
}

export function photoUrl(filename: string | null | undefined): string {
  return filename ? `/img/${filename}` : '/img/placeholder.svg';
}

/** 1 → ٠١ */
export function arabicIndex(n: number): string {
  return n.toLocaleString('ar-EG', { minimumIntegerDigits: 2, useGrouping: false });
}
