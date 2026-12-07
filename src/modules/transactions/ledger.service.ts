import { Injectable } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { referenceNo } from '../../common/utils/generators';
import { fromCents, toCents } from '../../common/utils/money';
import { Account } from '../accounts/entities/account.entity';
import { Transaction } from './entities/transaction.entity';
import type { TxType } from './entities/transaction.entity';

export interface PostInput {
  type: TxType;
  direction: 'debit' | 'credit';
  amount: number; // centavos
  fee?: number; // centavos, debits only
  description: string;
  reference_no?: string;
}

@Injectable()
export class LedgerService {
  /** Locks the accounts (ascending id) and returns them in a map. Call inside a transaction. */
  async lock(m: EntityManager, ids: number[]) {
    const sorted = [...new Set(ids)].sort((a, b) => a - b);
    const rows = await m.find(Account, {
      where: { account_id: In(sorted) },
      order: { account_id: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });
    return new Map(rows.map((row) => [row.account_id, row]));
  }

  assertActive(acc: Account, who: 'source' | 'recipient' = 'source') {
    if (acc.status !== 'active') {
      throw new AppException(
        422,
        'ACCOUNT_NOT_ACTIVE',
        who === 'source'
          ? 'This account is frozen or closed.'
          : 'The recipient account cannot receive money.',
      );
    }
  }

  /** Moves money on ONE locked account and writes its transactions row. */
  async post(m: EntityManager, acc: Account, p: PostInput) {
    const fee = p.fee ?? 0;
    const delta = p.direction === 'debit' ? -(p.amount + fee) : p.amount;
    const next = toCents(acc.balance) + delta;
    if (next < 0) {
      throw new AppException(
        422,
        'INSUFFICIENT_FUNDS',
        'Not enough balance for this transaction.',
        { amount: 'Not enough balance.' },
      );
    }
    acc.balance = fromCents(next);
    await m.update(
      Account,
      { account_id: acc.account_id },
      { balance: acc.balance },
    );

    return m.save(
      m.create(Transaction, {
        reference_no: p.reference_no ?? referenceNo(),
        account_id: acc.account_id,
        type: p.type,
        direction: p.direction,
        amount: fromCents(p.amount),
        fee: fromCents(fee),
        balance_after: acc.balance,
        status: 'completed',
        description: p.description.slice(0, 255),
      }),
    );
  }
}
