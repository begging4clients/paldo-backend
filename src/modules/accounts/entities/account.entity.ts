import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('accounts')
@Check(`"account_type" IN ('savings','checking')`)
@Check(`"status" IN ('active','frozen','closed')`)
@Check(`"currency" = 'PHP'`)
@Check(`"balance" >= 0`)
export class Account {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  account_id!: number;

  @Column({ type: 'int' })
  user_id!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 16, unique: true })
  account_number!: string;

  @Column({ type: 'varchar', length: 20 })
  account_type!: 'savings' | 'checking';

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  balance!: string;

  @Column({ type: 'char', length: 3, default: 'PHP' })
  currency!: string;

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status!: 'active' | 'frozen' | 'closed';

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at!: Date;
}
