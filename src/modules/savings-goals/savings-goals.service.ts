import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { defined } from '../../common/utils/defined';
import { fromCents, toCents } from '../../common/utils/money';
import { AccountsService } from '../accounts/accounts.service';
import { Transaction } from '../transactions/entities/transaction.entity';
import { LedgerService } from '../transactions/ledger.service';
import { fetchReceipt } from '../transactions/transaction.serializer';
import {
  ContributeDto,
  CreateGoalDto,
  UpdateGoalDto,
} from './dto/savings-goal.dto';
import { GoalContribution } from './entities/goal-contribution.entity';
import { SavingsGoal } from './entities/savings-goal.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SavingsGoalsService {
  constructor(
    private dataSource: DataSource,
    private ledger: LedgerService,
    private accounts: AccountsService,
    private notifications: NotificationsService,
  ) {}

  async list(userId: number) {
    const goals = await this.ownGoals(userId)
      .orderBy('g.created_at', 'DESC')
      .getMany();
    return Promise.all(goals.map((g) => this.withProgress(g)));
  }

  async one(userId: number, goalId: number) {
    return this.withProgress(await this.findOwned(userId, goalId));
  }

  async create(userId: number, dto: CreateGoalDto) {
    const account = await this.accounts.findOwned(userId, dto.account_id);
    this.ledger.assertActive(account);

    const repo = this.dataSource.getRepository(SavingsGoal);
    const saved = await repo.save(
      repo.create({ ...dto, target_amount: dto.target_amount.toFixed(2) }),
    );
    return this.one(userId, saved.goal_id);
  }

  async update(userId: number, goalId: number, dto: UpdateGoalDto) {
    // the frontend cancels a goal with PATCH { status: 'cancelled' }
    if (dto.status === 'cancelled') return this.cancel(userId, goalId);

    const goal = await this.findOwned(userId, goalId);
    this.assertGoalActive(goal);
    this.assertSameAccount(goal, dto.account_id);

    // account_id and status can't be edited, so they stay out of the update
    const { target_amount, account_id, status, ...rest } = dto;
    void account_id;
    void status;
    const changes = defined({
      ...rest,
      target_amount: target_amount?.toFixed(2),
    });
    if (Object.keys(changes).length) {
      // only updates if the goal is still active
      const result = await this.dataSource
        .getRepository(SavingsGoal)
        .update({ goal_id: goalId, status: 'active' }, changes);
      if (!result.affected) throw this.notActive();
    }
    return this.one(userId, goalId);
  }

  async contribute(userId: number, goalId: number, dto: ContributeDto) {
    const { txId, goal } = await this.dataSource.transaction(async (m) => {
      const { goal, account } = await this.lockGoal(m, userId, goalId);
      this.assertGoalActive(goal);
      this.assertSameAccount(goal, dto.account_id);
      this.ledger.assertActive(account);

      const tx = await this.ledger.post(m, account, {
        type: 'goal_contribution',
        direction: 'debit',
        amount: toCents(dto.amount),
        description: `Savings: ${goal.name}`,
      });
      await m.insert(GoalContribution, {
        transaction_id: tx.transaction_id,
        goal_id: goalId,
      });

      const saved = await this.savedCents(goalId, m);
      if (saved >= toCents(goal.target_amount)) {
        goal.status = 'completed';
        await m.update(
          SavingsGoal,
          { goal_id: goalId },
          { status: 'completed' },
        );
        await this.notifications.notify(
          m,
          userId,
          'Goal completed',
          `You reached your savings goal: ${goal.name}`,
          'bell',
          '/goals',
        );
      }
      return {
        txId: tx.transaction_id,
        goal: await this.withProgress(goal, m),
      };
    });

    return {
      transaction: await fetchReceipt(this.dataSource.manager, txId),
      goal,
    };
  }

  async cancel(userId: number, goalId: number) {
    return this.dataSource.transaction(async (m) => {
      const { goal, account } = await this.lockGoal(m, userId, goalId);
      if (goal.status === 'cancelled') throw this.notActive();

      const saved = await this.savedCents(goalId, m);
      if (saved > 0) {
        // the refund needs an account that can receive money
        this.ledger.assertActive(account);
        const tx = await this.ledger.post(m, account, {
          type: 'goal_contribution',
          direction: 'credit',
          amount: saved,
          description: `Savings returned: ${goal.name}`,
        });
        await m.insert(GoalContribution, {
          transaction_id: tx.transaction_id,
          goal_id: goalId,
        });
      }
      goal.status = 'cancelled';
      await m.update(SavingsGoal, { goal_id: goalId }, { status: 'cancelled' });
      return this.withProgress(goal, m);
    });
  }

  async contributions(userId: number, goalId: number) {
    await this.findOwned(userId, goalId);
    return this.dataSource.manager
      .createQueryBuilder(Transaction, 't')
      .innerJoin('t.goal_contribution', 'gc')
      .where('gc.goal_id = :goalId', { goalId })
      .orderBy('t.created_at', 'DESC')
      .getMany();
  }

  // ---------- helpers ----------

  private ownGoals(userId: number, m: EntityManager = this.dataSource.manager) {
    return m
      .createQueryBuilder(SavingsGoal, 'g')
      .innerJoin('g.account', 'a', 'a.user_id = :userId', { userId });
  }

  private async findOwned(userId: number, goalId: number, m?: EntityManager) {
    const goal = await this.ownGoals(userId, m)
      .where('g.goal_id = :goalId', { goalId })
      .getOne();
    if (!goal) {
      throw new AppException(404, 'NOT_FOUND', 'Savings goal not found.');
    }
    return goal;
  }

  // locks the funding account, then re-reads the goal so its status is current
  private async lockGoal(m: EntityManager, userId: number, goalId: number) {
    const { account_id } = await this.findOwned(userId, goalId, m);
    const locked = await this.ledger.lock(m, [account_id]);
    const goal = await this.findOwned(userId, goalId, m);
    return { goal, account: locked.get(account_id)! };
  }

  // saved amount is computed from the transactions, never stored
  private async savedCents(
    goalId: number,
    m: EntityManager = this.dataSource.manager,
  ) {
    const rows = (await m.query(
      `SELECT COALESCE(SUM(CASE WHEN t.direction = 'debit' THEN t.amount ELSE -t.amount END), 0) AS saved
       FROM goal_contributions gc
       JOIN transactions t ON t.transaction_id = gc.transaction_id AND t.status = 'completed'
       WHERE gc.goal_id = $1`,
      [goalId],
    )) as { saved: string }[];
    return toCents(rows[0].saved);
  }

  private async withProgress(g: SavingsGoal, m?: EntityManager) {
    const saved = await this.savedCents(g.goal_id, m);
    const target = toCents(g.target_amount);
    return {
      ...g,
      saved_amount: fromCents(saved),
      progress: Math.min(100, Math.floor((saved / target) * 100)),
    };
  }

  private assertGoalActive(goal: SavingsGoal) {
    if (goal.status !== 'active') throw this.notActive();
  }

  private assertSameAccount(goal: SavingsGoal, accountId?: number | null) {
    if (
      accountId !== undefined &&
      accountId !== null &&
      accountId !== goal.account_id
    ) {
      throw new AppException(
        422,
        'UNPROCESSABLE',
        'A goal always uses its own account.',
      );
    }
  }

  private notActive() {
    return new AppException(
      422,
      'GOAL_NOT_ACTIVE',
      'This goal is no longer active.',
    );
  }
}
