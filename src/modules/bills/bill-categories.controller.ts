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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { BillersService } from './billers.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/biller.dto';

@ApiTags('Bill categories')
@ApiBearerAuth()
@Controller('bill-categories')
export class BillCategoriesController {
  constructor(private svc: BillersService) {}

  @Get()
  list() {
    return this.svc.listCategories();
  }

  @Roles('admin')
  @Post()
  create(@Body() dto: CreateCategoryDto) {
    return this.svc.createCategory(dto);
  }

  @Roles('admin')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.svc.updateCategory(id, dto);
  }

  @Roles('admin')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.svc.removeCategory(id);
  }
}
