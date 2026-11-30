import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { BillPaymentsService } from './bill-payments.service';
import { CreateBillPaymentDto } from './dto/create-bill-payment.dto';

@ApiTags('Bill payments')
@ApiBearerAuth()
@Roles('customer')
@Controller('bill-payments')
export class BillPaymentsController {
  constructor(private svc: BillPaymentsService) {}

  @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateBillPaymentDto) {
    return this.svc.pay(u.userId, dto);
  }

  @Get()
  list(@CurrentUser() u: AuthUser, @Query() p: PaginationDto) {
    return this.svc.list(u.userId, p);
  }

  @Get(':id')
  receipt(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.receipt(u.userId, id);
  }
}
