import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';
import { Transaction } from '../../transactions/entities/transaction.entity';
import { Biller } from './biller.entity';

@Entity('bill_payments')
export class BillPayment {
  @PrimaryColumn({ type: 'int' })
  transaction_id!: number;

  @OneToOne(() => Transaction, (t) => t.bill_payment, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction;

  @Column({ type: 'int' })
  biller_id!: number;

  @ManyToOne(() => Biller, { onDelete: 'RESTRICT', eager: true })
  @JoinColumn({ name: 'biller_id' })
  biller!: Biller;

  @Column({ type: 'varchar', length: 50 })
  account_reference!: string;
}
