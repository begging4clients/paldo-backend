import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Account } from '../../accounts/entities/account.entity';
import { Transfer } from '../../transfers/entities/transfer.entity';
import { BillPayment } from '../../bills/entities/bill-payment.entity';
import { GoalContribution } from '../../savings-goals/entities/goal-contribution.entity';

export type TxType =
  'deposit' | 'withdrawal' | 'transfer' | 'bill_payment' | 'goal_contribution';

@Entity('transactions')
@Index(['account_id', 'created_at'])
@Check(
  `"type" IN ('deposit','withdrawal','transfer','bill_payment','goal_contribution')`,
)
@Check(`"direction" IN ('debit','credit')`)
@Check(`"status" IN ('pending','completed','failed','reversed')`)
@Check(`"amount" > 0`)
@Check(`"fee" >= 0`)
export class Transaction {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  transaction_id!: number;

  @Column({ type: 'varchar', length: 30, unique: true })
  reference_no!: string;

  @Column({ type: 'int' })
  account_id!: number;

  @ManyToOne(() => Account, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account!: Account;

  @Column({ type: 'varchar', length: 20 })
  type!: TxType;

  @Column({ type: 'varchar', length: 10 })
  direction!: 'debit' | 'credit';

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount!: string;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  fee!: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  balance_after!: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status!: 'pending' | 'completed' | 'failed' | 'reversed';

  @Column({ type: 'varchar', length: 255, nullable: true })
  description!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at!: Date;

  // inverse sides: let you load the detail row with relations
  @OneToOne(() => Transfer, (t) => t.transaction)
  transfer?: Transfer;

  @OneToOne(() => BillPayment, (b) => b.transaction)
  bill_payment?: BillPayment;

  @OneToOne(() => GoalContribution, (g) => g.transaction)
  goal_contribution?: GoalContribution;
}
