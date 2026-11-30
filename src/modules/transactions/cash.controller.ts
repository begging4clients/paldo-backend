import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CashService } from './cash.service';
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
}
