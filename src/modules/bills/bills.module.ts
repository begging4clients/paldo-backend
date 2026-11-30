import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsModule } from '../accounts/accounts.module';
import { Transaction } from '../transactions/entities/transaction.entity';
import { TransactionsModule } from '../transactions/transactions.module';
import { BillCategoriesController } from './bill-categories.controller';
import { BillPaymentsController } from './bill-payments.controller';
import { BillPaymentsService } from './bill-payments.service';
import { BillersController } from './billers.controller';
import { BillersService } from './billers.service';
import { BillCategory } from './entities/bill-category.entity';
import { BillPayment } from './entities/bill-payment.entity';
import { Biller } from './entities/biller.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([BillCategory, Biller, BillPayment, Transaction]),
    AccountsModule,
    TransactionsModule,
    NotificationsModule,
  ],
  controllers: [
    BillCategoriesController,
    BillPaymentsController,
    BillersController,
  ],
  providers: [BillersService, BillPaymentsService],
})
export class BillsModule {}
