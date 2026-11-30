import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BillCategoriesController } from './bill-categories.controller';
import { BillersController } from './billers.controller';
import { BillersService } from './billers.service';
import { BillCategory } from './entities/bill-category.entity';
import { BillPayment } from './entities/bill-payment.entity';
import { Biller } from './entities/biller.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BillCategory, Biller, BillPayment])],
  controllers: [BillCategoriesController, BillersController],
  providers: [BillersService],
})
export class BillsModule {}
