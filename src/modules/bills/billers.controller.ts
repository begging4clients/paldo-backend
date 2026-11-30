import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
import { BillersService } from './billers.service';
import {
  CreateBillerDto,
  ListBillersDto,
  UpdateBillerDto,
} from './dto/biller.dto';

@ApiTags('Billers')
@ApiBearerAuth()
@Controller('billers')
export class BillersController {
  constructor(private svc: BillersService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query() dto: ListBillersDto) {
    return this.svc.listBillers(u.role, dto);
  }

  @Get(':id')
  one(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.findBiller(id, u.role);
  }

  @Roles('admin')
  @Post()
  create(@Body() dto: CreateBillerDto) {
    return this.svc.createBiller(dto);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBillerDto) {
    return this.svc.updateBiller(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeBiller(id);
  }
}
