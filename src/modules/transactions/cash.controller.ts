import { Body, Controller, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CashService } from './cash.service';
import { AccountCashDto } from './dto/account-cash.dto';
import { CashDto } from './dto/cash.dto';

@ApiTags('Deposits and withdrawals')
@ApiBearerAuth()
@Roles('customer')
@Controller()
export class CashController {
  constructor(private svc: CashService) {}

  @Post('deposits')
  deposit(@CurrentUser() u: AuthUser, @Body() dto: CashDto) {
    return this.svc.deposit(u.userId, dto);
  }

  @Post('withdrawals')
  withdraw(@CurrentUser() u: AuthUser, @Body() dto: CashDto) {
    return this.svc.withdraw(u.userId, dto);
  }

  // these check the password, so they get a tighter rate limit
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('accounts/:id/deposit')
  depositToAccount(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AccountCashDto,
  ) {
    return this.svc.moveForAccount(u.userId, id, dto, 'deposit');
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('accounts/:id/withdraw')
  withdrawFromAccount(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AccountCashDto,
  ) {
    return this.svc.moveForAccount(u.userId, id, dto, 'withdrawal');
  }
}
