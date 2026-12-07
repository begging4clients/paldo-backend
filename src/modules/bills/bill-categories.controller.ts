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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { BillersService } from './billers.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/biller.dto';

@ApiTags('Bill categories')
@ApiBearerAuth()
@Controller()
export class BillCategoriesController {
  constructor(private svc: BillersService) {}

  @Get(['bill-categories', 'admin/bill-categories'])
  list() {
    return this.svc.listCategories();
  }

  @Roles('admin')
  @Post(['bill-categories', 'admin/bill-categories'])
  create(@Body() dto: CreateCategoryDto) {
    return this.svc.createCategory(dto);
  }

  @Roles('admin')
  @Patch(['bill-categories/:id', 'admin/bill-categories/:id'])
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.svc.updateCategory(id, dto);
  }

  // the frontend edits categories with PUT
  @Roles('admin')
  @Put(['bill-categories/:id', 'admin/bill-categories/:id'])
  replace(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.svc.updateCategory(id, dto);
  }

  @Roles('admin')
  @Delete(['bill-categories/:id', 'admin/bill-categories/:id'])
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeCategory(id);
  }
}
