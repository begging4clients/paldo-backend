import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('bill_categories')
export class BillCategory {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  category_id!: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  name!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  icon!: string | null;
}
