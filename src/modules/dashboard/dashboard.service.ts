import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { fromCents, toCents } from '../../common/utils/money';
import { AccountsService } from '../accounts/accounts.service';
import { ListTransactionsDto } from '../transactions/dto/list-transactions.dto';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class DashboardService {
  constructor(
    private dataSource: DataSource,
    private accounts: AccountsService,
    private transactions: TransactionsService,
  ) {}

  async summary(userId: number) {
    const accounts = await this.accounts.list(userId);
    const total = accounts
      .filter((a) => a.status !== 'closed')
      .reduce((sum, a) => sum + toCents(a.balance), 0);

    const recent = await this.transactions.list(
      userId,
      Object.assign(new ListTransactionsDto(), { page: 1, limit: 5 }),
    );

    const spending = (await this.dataSource.query(
      `SELECT t.type, SUM(t.amount + t.fee)::text AS total
       FROM transactions t JOIN accounts a ON a.account_id = t.account_id
       WHERE a.user_id = $1 AND t.direction = 'debit' AND t.status = 'completed'
         AND t.created_at >= date_trunc('month', now())
       GROUP BY t.type`,
      [userId],
    )) as { type: string; total: string }[];

    const flow = (await this.dataSource.query(
      `SELECT
         COALESCE(SUM(CASE WHEN t.direction = 'credit' THEN t.amount END), 0)::numeric(15,2)::text AS money_in,
         COALESCE(SUM(CASE WHEN t.direction = 'debit' THEN t.amount + t.fee END), 0)::numeric(15,2)::text AS money_out
       FROM transactions t JOIN accounts a ON a.account_id = t.account_id
       WHERE a.user_id = $1 AND t.status = 'completed'
         AND t.created_at >= date_trunc('month', now())`,
      [userId],
    )) as { money_in: string; money_out: string }[];

    return {
      total_balance: fromCents(total),
      accounts,
      recent_transactions: recent.data,
      this_month: { ...flow[0], spending_by_type: spending },
    };
  }
}
