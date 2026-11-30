import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { AppException } from '../../common/exceptions/app.exception';
import { toCents } from '../../common/utils/money';
import { AccountsService } from '../accounts/accounts.service';
import { Transaction } from '../transactions/entities/transaction.entity';
import { LedgerService } from '../transactions/ledger.service';
import { BillersService } from './billers.service';
import { CreateBillPaymentDto } from './dto/create-bill-payment.dto';
import { BillPayment } from './entities/bill-payment.entity';
import { peso } from '../../common/utils/peso';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class BillPaymentsService {
  constructor(
    private dataSource: DataSource,
    private ledger: LedgerService,
    private accounts: AccountsService,
    private billers: BillersService,
    private notifications: NotificationsService,
    @InjectRepository(Transaction) private txs: Repository<Transaction>,
  ) {}

  async pay(userId: number, dto: CreateBillPaymentDto) {
    // 404 if the biller is inactive
    const biller = await this.billers.findBiller(dto.biller_id, 'customer');

    if (!new RegExp(biller.reference_pattern).test(dto.account_reference)) {
      throw new AppException(
        422,
        'INVALID_REFERENCE',
        `${biller.reference_label} is not in the right format.`,
        { account_reference: `Enter a valid ${biller.reference_label}.` },
      );
    }

    const amount = toCents(dto.amount);
    if (
      amount < toCents(biller.min_amount) ||
      amount > toCents(biller.max_amount)
    ) {
      throw new AppException(
        422,
        'AMOUNT_OUT_OF_RANGE',
        `Amount must be between ₱${biller.min_amount} and ₱${biller.max_amount}.`,
      );
    }

    return this.dataSource.transaction(async (m) => {
      // ownership check, then lock before touching the balance
      await this.accounts.findOwned(userId, dto.account_id, m);
      const locked = await this.ledger.lock(m, [dto.account_id]);
      const acc = locked.get(dto.account_id)!;
      this.ledger.assertActive(acc);

      const tx = await this.ledger.post(m, acc, {
        type: 'bill_payment',
        direction: 'debit',
        amount,
        description: `Bill payment: ${biller.name}`,
      });
      await m.insert(BillPayment, {
        transaction_id: tx.transaction_id,
        biller_id: biller.biller_id,
        account_reference: dto.account_reference,
      });
      await this.notifications.notify(
        m,
        userId,
        'Bill paid',
        `You paid ${peso(amount)} to ${biller.name}`,
        'bell',
        '/history',
      );

      return {
        transaction_id: tx.transaction_id,
        reference_no: tx.reference_no,
        amount: tx.amount,
        balance_after: tx.balance_after,
        status: tx.status,
        biller: {
          biller_id: biller.biller_id,
          name: biller.name,
          category: biller.category.name,
        },
        account_reference: dto.account_reference,
        created_at: tx.created_at,
      };
    });
  }

  async list(userId: number, p: PaginationDto) {
    const [rows, total] = await this.ownPayments(userId)
      .orderBy('t.created_at', 'DESC')
      .skip((p.page - 1) * p.limit)
      .take(p.limit)
      .getManyAndCount();
    return paginate(rows, total, p);
  }

  async receipt(userId: number, transactionId: number) {
    const found = await this.ownPayments(userId)
      .andWhere('t.transaction_id = :id', { id: transactionId })
      .getOne();
    if (!found) {
      throw new AppException(404, 'NOT_FOUND', 'Bill payment not found.');
    }
    return found;
  }

  // joins the account only to check ownership, so balances are not returned
  private ownPayments(userId: number) {
    return this.txs
      .createQueryBuilder('t')
      .innerJoin('t.account', 'a', 'a.user_id = :userId', { userId })
      .innerJoinAndSelect('t.bill_payment', 'bp')
      .innerJoinAndSelect('bp.biller', 'b')
      .innerJoinAndSelect('b.category', 'c')
      .where("t.type = 'bill_payment'");
  }
}
