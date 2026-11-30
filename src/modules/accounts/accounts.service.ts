import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { accountNumber } from '../../common/utils/generators';
import { Account } from './entities/account.entity';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account) private accounts: Repository<Account>,
  ) {}

  list(userId: number) {
    return this.accounts.find({
      where: { user_id: userId },
      order: { created_at: 'ASC' },
    });
  }

  /** Used by every money module. Pass a manager + lock inside DB transactions. */
  async findOwned(
    userId: number,
    accountId: number,
    m?: EntityManager,
    lock = false,
  ) {
    const repo = m ? m.getRepository(Account) : this.accounts;
    const acc = await repo.findOne({
      where: { account_id: accountId, user_id: userId },
      ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });
    if (!acc) throw new AppException(404, 'NOT_FOUND', 'Account not found.');
    return acc;
  }

  async open(userId: number, type: Account['account_type']) {
    const count = await this.accounts.count({ where: { user_id: userId } });
    if (count >= 5) {
      throw new AppException(
        422,
        'UNPROCESSABLE',
        'You can have at most 5 accounts.',
      );
    }
    return this.accounts.save(
      this.accounts.create({
        user_id: userId,
        account_type: type,
        account_number: accountNumber(),
      }),
    );
  }

  async lookup(number: string) {
    const acc = await this.accounts.findOne({
      where: { account_number: number, status: 'active' },
      relations: ['user'],
    });
    if (!acc) {
      throw new AppException(
        404,
        'ACCOUNT_NOT_FOUND',
        'No active PALDO account has that number.',
      );
    }
    const [first, ...rest] = acc.user.full_name.trim().split(/\s+/);
    const lastInitial = rest.length ? ` ${rest[rest.length - 1][0]}.` : '';
    // Privacy: only a partial name, never the owner's id, email or balance
    return {
      account_number: acc.account_number,
      holder_name: `${first}${lastInitial}`,
      bank: 'PALDO',
    };
  }

  async setStatus(id: number, status: Account['status']) {
    const acc = await this.accounts.findOneBy({ account_id: id });
    if (!acc) throw new AppException(404, 'NOT_FOUND', 'Account not found.');
    if (status === 'closed' && Number(acc.balance) > 0) {
      throw new AppException(
        422,
        'UNPROCESSABLE',
        'Withdraw or transfer the balance before closing.',
      );
    }
    acc.status = status;
    return this.accounts.save(acc);
  }
}
