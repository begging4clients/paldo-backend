import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { paginate, PaginationDto } from '../../common/dto/pagination.dto';
import { AppException } from '../../common/exceptions/app.exception';
import { referenceNo } from '../../common/utils/generators';
import { toCents } from '../../common/utils/money';
import { AccountsService } from '../accounts/accounts.service';
import { Account } from '../accounts/entities/account.entity';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service';
import { Transaction } from '../transactions/entities/transaction.entity';
import { LedgerService } from '../transactions/ledger.service';
import { fetchReceipt } from '../transactions/transaction.serializer';
import { User } from '../users/entities/user.entity';
import { CreateTransferDto } from './dto/create-transfer.dto';
import { Transfer } from './entities/transfer.entity';
import { peso } from '../../common/utils/peso';
import { NotificationsService } from '../notifications/notifications.service';

const EXTERNAL_FEE = 1500; // ₱15.00 in centavos

@Injectable()
export class TransfersService {
  constructor(
    private dataSource: DataSource,
    private ledger: LedgerService,
    private accounts: AccountsService,
    private beneficiaries: BeneficiariesService,
    private notifications: NotificationsService,
    @InjectRepository(Transaction) private txs: Repository<Transaction>,
  ) {}

  async create(userId: number, dto: CreateTransferDto) {
    // simulated one-time code: only enforced when DEMO_OTP is set
    const demoOtp = process.env.DEMO_OTP;
    if (demoOtp && dto.otp !== demoOtp) {
      throw new AppException(422, 'INVALID_OTP', 'The code is incorrect.', {
        otp: 'That code is incorrect. Please try again.',
      });
    }

    const bank = dto.recipient_bank ?? 'PALDO';
    const internal = bank.toUpperCase() === 'PALDO';
    if (dto.beneficiary_id) {
      await this.beneficiaries.findOwned(userId, dto.beneficiary_id);
    }

    const txId = await this.dataSource.transaction(async (m) => {
      const src = await this.accounts.findOwned(
        userId,
        dto.source_account_id,
        m,
      );

      let destId: number | null = null;
      let destName = dto.recipient_name;
      if (internal) {
        const found = await m.findOne(Account, {
          where: { account_number: dto.recipient_account },
          relations: ['user'],
        });
        if (!found) {
          throw new AppException(
            404,
            'ACCOUNT_NOT_FOUND',
            'No PALDO account has that number.',
          );
        }
        if (found.account_id === src.account_id) {
          throw new AppException(
            422,
            'SAME_ACCOUNT',
            'You cannot transfer to the same account.',
          );
        }
        destId = found.account_id;
        destName = found.user.full_name; // save the real holder name
      }

      // lock first, then check balances and status
      const locked = await this.ledger.lock(
        m,
        destId ? [src.account_id, destId] : [src.account_id],
      );
      const source = locked.get(src.account_id)!;
      this.ledger.assertActive(source, 'source');
      const dest = destId ? locked.get(destId)! : null;
      if (dest) this.ledger.assertActive(dest, 'recipient');

      const amount = toCents(dto.amount);
      const fee = internal ? 0 : EXTERNAL_FEE;
      const recipientBank = internal ? 'PALDO' : bank;
      const ref = referenceNo();
      const sender = await m.findOneByOrFail(User, { user_id: userId });

      const debit = await this.ledger.post(m, source, {
        type: 'transfer',
        direction: 'debit',
        amount,
        fee,
        reference_no: ref,
        description: `Transfer to ${destName}${internal ? '' : ` (${bank})`}`,
      });
      await m.insert(Transfer, {
        transaction_id: debit.transaction_id,
        recipient_account_id: destId,
        beneficiary_id: dto.beneficiary_id ?? null,
        recipient_account: dto.recipient_account,
        recipient_name: destName,
        recipient_bank: recipientBank,
        note: dto.note ?? null,
      });

      if (dest) {
        await this.ledger.post(m, dest, {
          type: 'transfer',
          direction: 'credit',
          amount,
          reference_no: `${ref}-C`,
          description: `Transfer from ${sender.full_name}`,
        });
        await this.notifications.notify(
          m,
          dest.user_id,
          'Money received',
          `You received ${peso(amount)} from ${sender.full_name}`,
          'bell',
          '/history',
        );
      }

      return debit.transaction_id;
    });

    // read after the commit, so the row is visible
    return { transaction: await fetchReceipt(this.dataSource.manager, txId) };
  }

  async list(userId: number, p: PaginationDto) {
    const [rows, total] = await this.ownTransfers(userId)
      .andWhere("t.direction = 'debit'")
      .orderBy('t.created_at', 'DESC')
      .skip((p.page - 1) * p.limit)
      .take(p.limit)
      .getManyAndCount();
    return paginate(rows, total, p);
  }

  async receipt(userId: number, transactionId: number) {
    const found = await this.ownTransfers(userId)
      .andWhere('t.transaction_id = :id', { id: transactionId })
      .getOne();
    if (!found) {
      throw new AppException(404, 'NOT_FOUND', 'Transfer not found.');
    }
    return found;
  }

  // joins the account only to check ownership, so balances are not returned
  private ownTransfers(userId: number) {
    return this.txs
      .createQueryBuilder('t')
      .innerJoin('t.account', 'a', 'a.user_id = :userId', { userId })
      .innerJoinAndSelect('t.transfer', 'tr')
      .where("t.type = 'transfer'");
  }
}
