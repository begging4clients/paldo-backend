import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { toCents } from '../../common/utils/money';
import { AccountsService } from '../accounts/accounts.service';
import { User } from '../users/entities/user.entity';
import { AccountCashDto } from './dto/account-cash.dto';
import { CashDto } from './dto/cash.dto';
import { LedgerService } from './ledger.service';
import { fetchReceipt } from './transaction.serializer';

type CashType = 'deposit' | 'withdrawal';

@Injectable()
export class CashService {
  constructor(
    private dataSource: DataSource,
    private ledger: LedgerService,
    private accounts: AccountsService,
  ) {}

  // original routes: POST /deposits and /withdrawals
  deposit(userId: number, dto: CashDto) {
    return this.move(userId, dto.account_id, dto.amount, 'deposit');
  }

  withdraw(userId: number, dto: CashDto) {
    return this.move(userId, dto.account_id, dto.amount, 'withdrawal');
  }

  // frontend routes: POST /accounts/:id/deposit and /withdraw (password required)
  async moveForAccount(
    userId: number,
    accountId: number,
    dto: AccountCashDto,
    type: CashType,
  ) {
    await this.checkPassword(userId, dto.password);
    return this.move(userId, accountId, dto.amount, type, dto.description);
  }

  // 422, not 401: a 401 would log the user out of the frontend
  private async checkPassword(userId: number, password: string) {
    const user = await this.dataSource
      .getRepository(User)
      .findOneByOrFail({ user_id: userId });
    if (!(await bcrypt.compare(password, user.password_hash))) {
      throw new AppException(422, 'INVALID_PASSWORD', 'Incorrect password.', {
        password: 'Incorrect password.',
      });
    }
  }

  private async move(
    userId: number,
    accountId: number,
    amount: number,
    type: CashType,
    description?: string,
  ) {
    const isDeposit = type === 'deposit';

    const txId = await this.dataSource.transaction(async (m) => {
      await this.accounts.findOwned(userId, accountId, m);
      const locked = await this.ledger.lock(m, [accountId]);
      const account = locked.get(accountId)!;
      this.ledger.assertActive(account);

      const tx = await this.ledger.post(m, account, {
        type,
        direction: isDeposit ? 'credit' : 'debit',
        amount: toCents(amount),
        description:
          description ??
          (isDeposit ? 'Cash-in (simulated)' : 'Cash-out (simulated)'),
      });
      return tx.transaction_id;
    });

    // read after the commit, so the row is visible
    return { transaction: await fetchReceipt(this.dataSource.manager, txId) };
  }
}
