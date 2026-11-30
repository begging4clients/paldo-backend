import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { toCents } from '../../common/utils/money';
import { AccountsService } from '../accounts/accounts.service';
import { CashDto } from './dto/cash.dto';
import { LedgerService } from './ledger.service';

@Injectable()
export class CashService {
  constructor(
    private dataSource: DataSource,
    private ledger: LedgerService,
    private accounts: AccountsService,
  ) {}

  deposit(userId: number, dto: CashDto) {
    return this.move(userId, dto, 'deposit');
  }

  withdraw(userId: number, dto: CashDto) {
    return this.move(userId, dto, 'withdrawal');
  }

  private move(userId: number, dto: CashDto, type: 'deposit' | 'withdrawal') {
    const isDeposit = type === 'deposit';

    return this.dataSource.transaction(async (m) => {
      await this.accounts.findOwned(userId, dto.account_id, m);
      const locked = await this.ledger.lock(m, [dto.account_id]);
      const account = locked.get(dto.account_id)!;
      this.ledger.assertActive(account);

      const tx = await this.ledger.post(m, account, {
        type,
        direction: isDeposit ? 'credit' : 'debit',
        amount: toCents(dto.amount),
        description: isDeposit ? 'Cash-in (simulated)' : 'Cash-out (simulated)',
      });

      return {
        transaction_id: tx.transaction_id,
        reference_no: tx.reference_no,
        account_id: tx.account_id,
        type: tx.type,
        amount: tx.amount,
        balance_after: tx.balance_after,
        status: tx.status,
        created_at: tx.created_at,
      };
    });
  }
}
