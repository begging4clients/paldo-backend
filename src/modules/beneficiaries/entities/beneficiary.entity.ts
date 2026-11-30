import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('beneficiaries')
export class Beneficiary {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  beneficiary_id!: number;

  @Column({ type: 'int' })
  user_id!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  nickname!: string | null;

  @Column({ type: 'varchar', length: 16 })
  account_number!: string;

  @Column({ type: 'varchar', length: 100 })
  bank_name!: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;
}
