import { accountNumber, mask, referenceNo } from './generators';

describe('generators', () => {
  it('makes a dated reference number', () => {
    const ref = referenceNo(new Date('2026-12-01T00:00:00Z'));
    expect(ref).toMatch(/^PALDO-20261201-\d{6}$/);
  });

  it('makes a 16-digit account number starting with 1024', () => {
    expect(accountNumber()).toMatch(/^1024\d{12}$/);
  });

  it('hides all but the last 4 digits', () => {
    expect(mask('1024783456001234')).toBe('•••• 1234');
  });
});
