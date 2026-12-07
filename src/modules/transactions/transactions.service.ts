import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate } from '../../common/dto/pagination.dto';
import { AppException } from '../../common/exceptions/app.exception';
import { ListTransactionsDto } from './dto/list-transactions.dto';
import { Transaction } from './entities/transaction.entity';
import { toApiTransaction } from './transaction.serializer';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction) private txs: Repository<Transaction>,
  ) {}

  async list(userId: number, f: ListTransactionsDto) {
    // no page or limit sent: return everything (capped at 1000)
    const paged = f.page !== undefined || f.limit !== undefined;
    const page = f.page ?? 1;
    const limit = f.limit ?? (paged ? 20 : 1000);

    const qb = this.ownTransactions(userId)
      .leftJoinAndSelect('t.transfer', 'tr')
      .leftJoinAndSelect('t.bill_payment', 'bp')
      .leftJoinAndSelect('bp.biller', 'b')
      .leftJoinAndSelect('b.category', 'c')
      .leftJoinAndSelect('t.goal_contribution', 'gc')
      .leftJoinAndSelect('gc.goal', 'g')
      .orderBy('t.created_at', 'DESC')
      .addOrderBy('t.transaction_id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (f.account_id) {
      qb.andWhere('t.account_id = :acc', { acc: f.account_id });
    }
    if (f.type) qb.andWhere('t.type = :type', { type: f.type });
    if (f.status) qb.andWhere('t.status = :status', { status: f.status });
    if (f.direction) {
      qb.andWhere('t.direction = :dir', { dir: f.direction });
    }
    if (f.from) qb.andWhere('t.created_at >= :from', { from: f.from });
    if (f.to) {
      qb.andWhere("t.created_at < (CAST(:to AS date) + interval '1 day')", {
        to: f.to,
      });
    }
    if (f.q) {
      qb.andWhere('(t.reference_no ILIKE :q OR t.description ILIKE :q)', {
        q: `%${f.q}%`,
      });
    }

    const [rows, total] = await qb.getManyAndCount();
    return paginate(rows.map(toApiTransaction), total, { page, limit });
  }

  async detail(userId: number, id: number) {
    const found = await this.ownTransactions(userId)
      .leftJoinAndSelect('t.transfer', 'tr')
      .leftJoinAndSelect('t.bill_payment', 'bp')
      .leftJoinAndSelect('bp.biller', 'b')
      .leftJoinAndSelect('b.category', 'c')
      .leftJoinAndSelect('t.goal_contribution', 'gc')
      .leftJoinAndSelect('gc.goal', 'g')
      .andWhere('t.transaction_id = :id', { id })
      .getOne();
    if (!found) {
      throw new AppException(404, 'NOT_FOUND', 'Transaction not found.');
    }
    return toApiTransaction(found);
  }

  // only the user's own accounts, with just the number and type (no balance)
  private ownTransactions(userId: number) {
    return this.txs
      .createQueryBuilder('t')
      .innerJoin('t.account', 'a', 'a.user_id = :userId', { userId })
      .addSelect(['a.account_number', 'a.account_type']);
  }
}
