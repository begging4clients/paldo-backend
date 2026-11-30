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
import { CreateTransferDto } from './dto/create-transfer.dto';
import { TransfersService } from './transfers.service';

@ApiTags('Transfers')
@ApiBearerAuth()
@Roles('customer')
@Controller('transfers')
export class TransfersController {
  constructor(private svc: TransfersService) {}

  @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateTransferDto) {
    return this.svc.create(u.userId, dto);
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
