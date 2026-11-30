import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsModule } from '../accounts/accounts.module';
import { CashController } from './cash.controller';
import { CashService } from './cash.service';
import { Transaction } from './entities/transaction.entity';
import { LedgerService } from './ledger.service';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction]), AccountsModule],
  controllers: [TransactionsController, CashController],
  providers: [LedgerService, TransactionsService, CashService],
  exports: [LedgerService, TransactionsService],
})
export class TransactionsModule {}
