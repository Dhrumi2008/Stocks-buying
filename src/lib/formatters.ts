// Indian Number Formatting & Rupee Display Utilities

const inrIntegerFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(amount: number, decimals: 0 | 2 = 2): string {
  if (!Number.isFinite(amount)) return '₹0';
  const sign = amount < 0 ? '-' : '';
  const absVal = Math.abs(amount);
  const formatted =
    decimals === 0 ? inrIntegerFormatter.format(Math.round(absVal)) : inrDecimalFormatter.format(absVal);
  return `${sign}₹${formatted}`;
}

export function formatIndianNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return indianNumberFormatter.format(Math.round(value));
}

export function formatCrores(crores: number): string {
  if (!Number.isFinite(crores)) return '₹0 Cr';
  if (crores >= 1) {
    return `₹${inrDecimalFormatter.format(crores)} Cr`;
  }
  const lakhs = crores * 100;
  return `₹${inrDecimalFormatter.format(lakhs)} L`;
}

export function formatVolume(shares: number): string {
  if (!Number.isFinite(shares)) return '0';
  if (shares >= 10000000) {
    return `${(shares / 10000000).toFixed(2)} Cr`;
  }
  if (shares >= 100000) {
    return `${(shares / 100000).toFixed(2)} L`;
  }
  return formatIndianNumber(shares);
}

export function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
