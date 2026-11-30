import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Account } from '../../accounts/entities/account.entity';

@Entity('savings_goals')
@Check(`"target_amount" > 0`)
@Check(`"status" IN ('active','completed','cancelled')`)
export class SavingsGoal {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  goal_id!: number;

  @Column({ type: 'int' })
  account_id!: number;

  @ManyToOne(() => Account, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account!: Account;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  target_amount!: string;

  @Column({ type: 'date', nullable: true })
  target_date!: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  icon_color!: string | null;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status!: 'active' | 'completed' | 'cancelled';

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;
}
