import { fromCents, toCents } from './money';

describe('money', () => {
  it('converts pesos to centavos', () => {
    expect(toCents('48250.75')).toBe(4825075);
    expect(toCents(0.1) + toCents(0.2)).toBe(30);
  });

  it('converts centavos to a 2-decimal string', () => {
    expect(fromCents(150000)).toBe('1500.00');
    expect(fromCents(5)).toBe('0.05');
  });
});
