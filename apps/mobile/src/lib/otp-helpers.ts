export function sanitizeOtpDigits(raw: string, length: number): string {
  return raw.replace(/\D/g, '').slice(0, length);
}

export function applyOtpBackspace(current: string): string {
  if (current.length === 0) return '';
  return current.slice(0, -1);
}

export function getOtpSlotDisplay(value: string, index: number): {
  digit: string;
  isFilled: boolean;
  isActive: boolean;
} {
  const digit = value[index] ?? '';
  const isFilled = digit.length === 1;
  const activeIndex = Math.min(value.length, index);
  const isActive = value.length === index || (index === 0 && value.length === 0) || activeIndex === -1;
  return { digit, isFilled, isActive };
}
