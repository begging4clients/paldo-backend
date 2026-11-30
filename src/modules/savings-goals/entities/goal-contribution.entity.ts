import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';
import { Transaction } from '../../transactions/entities/transaction.entity';
import { SavingsGoal } from './savings-goal.entity';

@Entity('goal_contributions')
export class GoalContribution {
  @PrimaryColumn({ type: 'int' })
  transaction_id!: number;

  @OneToOne(() => Transaction, (t) => t.goal_contribution, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction;

  @Column({ type: 'int' })
  goal_id!: number;

  @ManyToOne(() => SavingsGoal, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'goal_id' })
  goal!: SavingsGoal;
}
