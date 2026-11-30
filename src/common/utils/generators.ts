import { randomInt } from 'crypto';

/** PALDO-20261020-000582 */
export function referenceNo(date = new Date()): string {
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `PALDO-${ymd}-${String(randomInt(0, 1_000_000)).padStart(6, '0')}`;
}

/** 16 digits, starts with 1024 so PALDO numbers are easy to recognise */
export function accountNumber(): string {
  let n = '1024';
  while (n.length < 16) n += String(randomInt(0, 10));
  return n;
}

export const mask = (acct: string) => `•••• ${acct.slice(-4)}`;
