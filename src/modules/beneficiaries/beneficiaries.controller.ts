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
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { BeneficiariesService } from './beneficiaries.service';
import {
  CreateBeneficiaryDto,
  SearchBeneficiariesDto,
  UpdateBeneficiaryDto,
} from './dto/beneficiary.dto';

@ApiTags('Beneficiaries')
@ApiBearerAuth()
@Roles('customer')
@Controller('beneficiaries')
export class BeneficiariesController {
  constructor(private svc: BeneficiariesService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query() dto: SearchBeneficiariesDto) {
    return this.svc.list(u.userId, dto.q);
  }

  @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateBeneficiaryDto) {
    return this.svc.create(u.userId, dto);
  }

  @Get(':id')
  one(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.findOwned(u.userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBeneficiaryDto,
  ) {
    return this.svc.update(u.userId, id, dto);
  }

  // the frontend edits with PUT; same behaviour as PATCH
  @Put(':id')
  replace(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBeneficiaryDto,
  ) {
    return this.svc.update(u.userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.svc.remove(u.userId, id);
  }
}
