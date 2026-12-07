import { EntityManager } from 'typeorm';
import { mask } from '../../common/utils/generators';
import { Transaction } from './entities/transaction.entity';

// one response shape for every transaction
export function toApiTransaction(t: Transaction) {
  const { transfer, bill_payment, goal_contribution, account, ...base } = t;
  return {
    ...base,
    account_number: account?.account_number,
    ...(transfer && {
      transfer: {
        recipient_name: transfer.recipient_name,
        recipient_account: mask(transfer.recipient_account),
        recipient_bank: transfer.recipient_bank,
        recipient_account_id: transfer.recipient_account_id,
        note: transfer.note,
      },
    }),
    ...(bill_payment && {
      bill_payment: {
        biller_id: bill_payment.biller_id,
        biller_name: bill_payment.biller?.name,
        category_name: bill_payment.biller?.category?.name,
        account_reference: bill_payment.account_reference,
      },
    }),
    ...(goal_contribution && {
      goal_contribution: {
        goal_id: goal_contribution.goal_id,
        goal_name: goal_contribution.goal?.name,
      },
    }),
  };
}

// loads a transaction with its subtype, after the database transaction has committed
export async function fetchReceipt(m: EntityManager, transactionId: number) {
  const t = await m
    .createQueryBuilder(Transaction, 't')
    .leftJoinAndSelect('t.account', 'a')
    .leftJoinAndSelect('t.transfer', 'tr')
    .leftJoinAndSelect('t.bill_payment', 'bp')
    .leftJoinAndSelect('bp.biller', 'b')
    .leftJoinAndSelect('b.category', 'c')
    .leftJoinAndSelect('t.goal_contribution', 'gc')
    .leftJoinAndSelect('gc.goal', 'g')
    .where('t.transaction_id = :id', { id: transactionId })
    .getOneOrFail();
  return toApiTransaction(t);
}
