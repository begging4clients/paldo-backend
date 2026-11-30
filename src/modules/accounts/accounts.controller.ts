import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AccountsService } from './accounts.service';
import {
  LookupDto,
  OpenAccountDto,
  UpdateAccountStatusDto,
} from './dto/account.dto';

@ApiTags('Accounts')
@ApiBearerAuth()
@Controller('accounts')
export class AccountsController {
  constructor(private svc: AccountsService) {}

  @Roles('customer')
  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.svc.list(u.userId);
  }

  @Roles('customer')
  @Post()
  open(@CurrentUser() u: AuthUser, @Body() dto: OpenAccountDto) {
    return this.svc.open(u.userId, dto.account_type);
  }

  // must stay ABOVE ':id'
  @Roles('customer')
  @Get('lookup')
  lookup(@Query() dto: LookupDto) {
    return this.svc.lookup(dto.account_number);
  }

  @Roles('customer')
  @Get(':id')
  one(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.findOwned(u.userId, id);
  }

  @Roles('admin')
  @Patch(':id/status')
  status(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAccountStatusDto,
  ) {
    return this.svc.setStatus(id, dto.status);
  }
}
