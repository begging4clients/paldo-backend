import { EntityManager } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { Account } from '../accounts/entities/account.entity';
import { LedgerService } from './ledger.service';
import type { PostInput } from './ledger.service';

describe('LedgerService.post', () => {
  const ledger = new LedgerService();
  const update = jest.fn();
  const manager = {
    update,
    create: (_entity: unknown, value: object) => value,
    save: (value: object) => Promise.resolve({ transaction_id: 1, ...value }),
  } as unknown as EntityManager;

  const account = (balance: string) => ({ account_id: 1, balance }) as Account;
  const input = (changes: Partial<PostInput>): PostInput => ({
    type: 'transfer',
    direction: 'debit',
    amount: 0,
    description: 'test',
    ...changes,
  });

  beforeEach(() => update.mockClear());

  it('debits the amount plus fee and records the balance', async () => {
    const acc = account('100.00');
    const tx = await ledger.post(
      manager,
      acc,
      input({ amount: 5000, fee: 1500 }),
    );
    expect(acc.balance).toBe('35.00');
    expect(tx.balance_after).toBe('35.00');
    expect(tx.fee).toBe('15.00');
    expect(update).toHaveBeenCalledWith(
      Account,
      { account_id: 1 },
      { balance: '35.00' },
    );
  });

  it('credits money without a fee', async () => {
    const acc = account('0.00');
    await ledger.post(
      manager,
      acc,
      input({ direction: 'credit', amount: 150000 }),
    );
    expect(acc.balance).toBe('1500.00');
  });

  it('refuses to overdraw and changes nothing', async () => {
    const acc = account('10.00');
    await expect(
      ledger.post(manager, acc, input({ amount: 1001 })),
    ).rejects.toBeInstanceOf(AppException);
    expect(update).not.toHaveBeenCalled();
    expect(acc.balance).toBe('10.00');
  });

  it('avoids decimal rounding errors', async () => {
    const acc = account('0.10');
    await ledger.post(manager, acc, input({ direction: 'credit', amount: 20 }));
    expect(acc.balance).toBe('0.30');
  });
});
