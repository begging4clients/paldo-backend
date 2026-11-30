import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  ContributeDto,
  CreateGoalDto,
  UpdateGoalDto,
} from './dto/savings-goal.dto';
import { SavingsGoalsService } from './savings-goals.service';

@ApiTags('Savings goals')
@ApiBearerAuth()
@Roles('customer')
@Controller('savings-goals')
export class SavingsGoalsController {
  constructor(private svc: SavingsGoalsService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.svc.list(u.userId);
  }

  @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateGoalDto) {
    return this.svc.create(u.userId, dto);
  }

  @Get(':id')
  one(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.one(u.userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGoalDto,
  ) {
    return this.svc.update(u.userId, id, dto);
  }

  @Delete(':id')
  cancel(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.cancel(u.userId, id);
  }

  @Post(':id/contributions')
  contribute(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ContributeDto,
  ) {
    return this.svc.contribute(u.userId, id, dto);
  }

  @Get(':id/contributions')
  history(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.contributions(u.userId, id);
  }
}
