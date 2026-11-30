import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BillCategory } from './bill-category.entity';

@Entity('billers')
@Check(`"min_amount" > 0`)
@Check(`"max_amount" >= "min_amount"`)
@Check(`"status" IN ('active','inactive')`)
export class Biller {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  biller_id!: number;

  @Column({ type: 'int' })
  category_id!: number;

  @ManyToOne(() => BillCategory, { onDelete: 'RESTRICT', eager: true })
  @JoinColumn({ name: 'category_id' })
  category!: BillCategory;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 50 })
  reference_label!: string;

  @Column({ type: 'varchar', length: 100 })
  reference_pattern!: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  min_amount!: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  max_amount!: string;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status!: 'active' | 'inactive';
}
