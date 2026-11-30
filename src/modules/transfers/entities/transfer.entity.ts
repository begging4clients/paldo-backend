import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';
import { Transaction } from '../../transactions/entities/transaction.entity';
import { Account } from '../../accounts/entities/account.entity';
import { Beneficiary } from '../../beneficiaries/entities/beneficiary.entity';

@Entity('transfers')
export class Transfer {
  @PrimaryColumn({ type: 'int' })
  transaction_id!: number;

  @OneToOne(() => Transaction, (t) => t.transfer, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'transaction_id' })
  transaction!: Transaction;

  @Column({ type: 'int', nullable: true })
  recipient_account_id!: number | null;

  // named _ref because recipient_account is already the snapshot column
  @ManyToOne(() => Account, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'recipient_account_id' })
  recipient_account_ref!: Account | null;

  @Column({ type: 'int', nullable: true })
  beneficiary_id!: number | null;

  @ManyToOne(() => Beneficiary, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'beneficiary_id' })
  beneficiary!: Beneficiary | null;

  @Column({ type: 'varchar', length: 16 })
  recipient_account!: string;

  @Column({ type: 'varchar', length: 100 })
  recipient_name!: string;

  @Column({ type: 'varchar', length: 100 })
  recipient_bank!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  note!: string | null;
}
