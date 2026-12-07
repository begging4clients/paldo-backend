import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Not, Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import {
  CreateBeneficiaryDto,
  UpdateBeneficiaryDto,
} from './dto/beneficiary.dto';
import { Beneficiary } from './entities/beneficiary.entity';

@Injectable()
export class BeneficiariesService {
  constructor(
    @InjectRepository(Beneficiary) private repo: Repository<Beneficiary>,
  ) {}

  list(userId: number, q?: string) {
    const where = q
      ? [
          { user_id: userId, name: ILike(`%${q}%`) },
          { user_id: userId, nickname: ILike(`%${q}%`) },
        ]
      : { user_id: userId };
    return this.repo.find({ where, order: { name: 'ASC' } });
  }

  async findOwned(userId: number, id: number) {
    const found = await this.repo.findOneBy({
      beneficiary_id: id,
      user_id: userId,
    });
    if (!found) {
      throw new AppException(404, 'NOT_FOUND', 'Beneficiary not found.');
    }
    return found;
  }

  async create(userId: number, dto: CreateBeneficiaryDto) {
    const exists = await this.repo.exists({
      where: {
        user_id: userId,
        account_number: dto.account_number,
        bank_name: dto.bank_name,
      },
    });
    if (exists) throw this.duplicate();
    return this.repo.save(this.repo.create({ ...dto, user_id: userId }));
  }

  async update(userId: number, id: number, dto: UpdateBeneficiaryDto) {
    const current = await this.findOwned(userId, id);
    // keep only the fields that were actually sent
    const changes: UpdateBeneficiaryDto = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    const updated = Object.assign(current, changes);
    const clash = await this.repo.exists({
      where: {
        beneficiary_id: Not(id),
        user_id: userId,
        account_number: updated.account_number,
        bank_name: updated.bank_name,
      },
    });
    if (clash) throw this.duplicate();
    return this.repo.save(updated);
  }

  async remove(userId: number, id: number) {
    // transfers keep their own copy of the details
    await this.repo.remove(await this.findOwned(userId, id));
  }

  private duplicate() {
    return new AppException(
      409,
      'DUPLICATE_BENEFICIARY',
      'You already saved this recipient.',
      { account_number: 'You already saved this account.' },
    );
  }
}
