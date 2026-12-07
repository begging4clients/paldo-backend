import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { defined } from '../../common/utils/defined';
import {
  CreateBillerDto,
  CreateCategoryDto,
  ListBillersDto,
  UpdateBillerDto,
  UpdateCategoryDto,
} from './dto/biller.dto';
import { BillCategory } from './entities/bill-category.entity';
import { BillPayment } from './entities/bill-payment.entity';
import { Biller } from './entities/biller.entity';

// what the app receives: the biller plus its category name as plain text
const show = (b: Biller) => ({ ...b, category_name: b.category.name });

@Injectable()
export class BillersService {
  constructor(
    @InjectRepository(BillCategory) private cats: Repository<BillCategory>,
    @InjectRepository(Biller) private billers: Repository<Biller>,
    @InjectRepository(BillPayment) private payments: Repository<BillPayment>,
  ) {}

  // ---------- categories ----------

  listCategories() {
    return this.cats.find({ order: { name: 'ASC' } });
  }

  // a duplicate name becomes 409 through the exception filter
  createCategory(dto: CreateCategoryDto) {
    return this.cats.save(this.cats.create(dto));
  }

  async updateCategory(id: number, dto: UpdateCategoryDto) {
    const category = await this.cats.findOneBy({ category_id: id });
    if (!category) throw this.notFound('Category');
    return this.cats.save(Object.assign(category, defined(dto)));
  }

  async removeCategory(id: number) {
    if (await this.billers.exists({ where: { category_id: id } })) {
      throw new AppException(
        409,
        'CATEGORY_IN_USE',
        'Move or delete its billers first.',
      );
    }
    const result = await this.cats.delete({ category_id: id });
    if (!result.affected) throw this.notFound('Category');
  }

  // ---------- billers ----------

  // everyone sees every biller; the app greys out the inactive ones
  async listBillers(dto: ListBillersDto) {
    const rows = await this.billers.find({
      where: dto.category_id ? { category_id: dto.category_id } : {},
      order: { name: 'ASC' },
    });
    return rows.map(show);
  }

  // the biller as stored (used when paying)
  async findBiller(id: number) {
    const biller = await this.billers.findOneBy({ biller_id: id });
    if (!biller) {
      throw new AppException(404, 'BILLER_NOT_FOUND', 'Biller not found.');
    }
    return biller;
  }

  // the biller as the app sees it
  async getBiller(id: number) {
    return show(await this.findBiller(id));
  }

  async createBiller(dto: CreateBillerDto) {
    this.checkRules(dto.reference_pattern, dto.min_amount, dto.max_amount);
    await this.ensureCategory(dto.category_id);
    const saved = await this.billers.save(
      this.billers.create({
        ...dto,
        min_amount: dto.min_amount.toFixed(2),
        max_amount: dto.max_amount.toFixed(2),
      }),
    );
    return this.getBiller(saved.biller_id);
  }

  async updateBiller(id: number, dto: UpdateBillerDto) {
    const current = await this.findBiller(id);
    const { min_amount, max_amount, ...rest } = dto;
    const min = min_amount ?? Number(current.min_amount);
    const max = max_amount ?? Number(current.max_amount);
    this.checkRules(
      rest.reference_pattern ?? current.reference_pattern,
      min,
      max,
    );
    if (rest.category_id) await this.ensureCategory(rest.category_id);
    await this.billers.update(
      { biller_id: id },
      {
        ...defined(rest),
        min_amount: min.toFixed(2),
        max_amount: max.toFixed(2),
      },
    );
    return this.getBiller(id);
  }

  async removeBiller(id: number) {
    if (await this.payments.exists({ where: { biller_id: id } })) {
      throw new AppException(
        409,
        'BILLER_IN_USE',
        'This biller has payments. Set it to inactive instead.',
      );
    }
    const result = await this.billers.delete({ biller_id: id });
    if (!result.affected) throw this.notFound('Biller');
  }

  // ---------- helpers ----------

  private checkRules(pattern: string, min: number, max: number) {
    try {
      new RegExp(pattern);
    } catch {
      throw this.fieldError('reference_pattern', 'Not a valid pattern.');
    }
    if (max < min) {
      throw this.fieldError(
        'max_amount',
        'Maximum must be at least the minimum.',
      );
    }
  }

  private async ensureCategory(id: number) {
    if (!(await this.cats.exists({ where: { category_id: id } }))) {
      throw this.notFound('Category');
    }
  }

  private notFound(what: string) {
    return new AppException(404, 'NOT_FOUND', `${what} not found.`);
  }

  private fieldError(field: string, message: string) {
    return new AppException(
      400,
      'VALIDATION_ERROR',
      'Please review the highlighted fields.',
      { [field]: message },
    );
  }
}
