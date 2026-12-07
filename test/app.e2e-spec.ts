import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

interface Body {
  data: any;
  error: { code: string; fields?: Record<string, string> };
}

describe('PALDO API (e2e)', () => {
  let app: INestApplication<App>;
  let alex: string;
  let admin: string;
  let accountId: number;
  const bearer = { type: 'bearer' as const };
  const api = () => request(app.getHttpServer());
  const maria = {
    recipient_account: '1024783456001234',
    recipient_name: 'Maria Santos',
  };

  const login = async (identity: string, password: string) => {
    const res = await api()
      .post('/api/auth/login')
      .send({ identity, password })
      .expect(200);
    return (res.body as Body).data.access_token as string;
  };

  beforeAll(async () => {
    // safety check: never run against the real database
    if (!process.env.DATABASE_URL?.endsWith('/paldo_test')) {
      throw new Error('Run these tests with: npm run test:e2e');
    }
    const mod = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = mod.createNestApplication();
    configureApp(app);
    await app.init();

    alex = await login('alex', 'Demo@12345');
    admin = await login('admin', 'Admin@12345');
    const res = await api().get('/api/accounts').auth(alex, bearer);
    accountId = (res.body as Body).data.find(
      (a: { account_type: string }) => a.account_type === 'savings',
    ).account_id;
  });

  afterAll(() => app?.close());

  it('rejects a wrong password', async () => {
    const res = await api()
      .post('/api/auth/login')
      .send({ identity: 'alex', password: 'nope-nope' })
      .expect(401);
    expect((res.body as Body).error.code).toBe('INVALID_CREDENTIALS');
  });

  it('requires a token', () => api().get('/api/accounts').expect(401));

  it('blocks customers from admin routes', () =>
    api().get('/api/users').auth(alex, bearer).expect(403));

  it('lets admins list users without password hashes', async () => {
    const res = await api().get('/api/users').auth(admin, bearer).expect(200);
    expect(res.text).not.toContain('password_hash');
  });

  it('validates the transfer body', async () => {
    const res = await api()
      .post('/api/transfers')
      .auth(alex, bearer)
      .send({ ...maria, source_account_id: accountId, amount: -5 })
      .expect(400);
    expect((res.body as Body).error.fields).toHaveProperty('amount');
  });

  it('transfers money and updates the balance', async () => {
    const res = await api()
      .post('/api/transfers')
      .auth(alex, bearer)
      .send({ ...maria, source_account_id: accountId, amount: 1500 })
      .expect(201);
    expect((res.body as Body).data.transaction.balance_after).toBe('46750.75');
  });

  it('refuses an overdraft and keeps the balance', async () => {
    const res = await api()
      .post('/api/transfers')
      .auth(alex, bearer)
      .send({ ...maria, source_account_id: accountId, amount: 50000 })
      .expect(422);
    expect((res.body as Body).error.code).toBe('INSUFFICIENT_FUNDS');

    const acc = await api()
      .get(`/api/accounts/${accountId}`)
      .auth(alex, bearer);
    expect((acc.body as Body).data.balance).toBe('46750.75');
  });

  it('creates, reads, updates and deletes a beneficiary', async () => {
    const made = await api()
      .post('/api/beneficiaries')
      .auth(alex, bearer)
      .send({ name: 'Juan', account_number: '1234567890', bank_name: 'BDO' })
      .expect(201);
    const url = `/api/beneficiaries/${(made.body as Body).data.beneficiary_id}`;

    await api().get(url).auth(alex, bearer).expect(200);
    await api()
      .patch(url)
      .auth(alex, bearer)
      .send({ nickname: 'J' })
      .expect(200);
    await api().delete(url).auth(alex, bearer).expect(204);
  });

  it('accepts amounts sent as strings', () =>
    api()
      .post('/api/transfers')
      .auth(alex, bearer)
      .send({ ...maria, source_account_id: accountId, amount: '10.00' })
      .expect(201));

  it('rejects a deposit with a wrong password (422, not 401)', async () => {
    const res = await api()
      .post(`/api/accounts/${accountId}/deposit`)
      .auth(alex, bearer)
      .send({ amount: '100.00', description: 'Cash-in', password: 'wrong' })
      .expect(422);
    expect((res.body as Body).error.code).toBe('INVALID_PASSWORD');
    expect((res.body as Body).error.fields).toHaveProperty('password');
  });

  it('deposits with the right password', async () => {
    const res = await api()
      .post(`/api/accounts/${accountId}/deposit`)
      .auth(alex, bearer)
      .send({
        amount: '100.00',
        description: 'Cash-in',
        method: 'bank',
        funding_detail: null,
        password: 'Demo@12345',
      })
      .expect(201);
    expect((res.body as Body).data.transaction.type).toBe('deposit');
  });

  it('creates, funds and cancels a goal the way the frontend does', async () => {
    const made = await api()
      .post('/api/savings-goals')
      .auth(alex, bearer)
      .send({ account_id: accountId, name: 'Trip', target_amount: '1000.00' })
      .expect(201);
    const id = (made.body as Body).data.goal_id;

    const paid = await api()
      .post(`/api/savings-goals/${id}/contributions`)
      .auth(alex, bearer)
      .send({ account_id: accountId, amount: '100.00' })
      .expect(201);
    expect((paid.body as Body).data.transaction.type).toBe('goal_contribution');
    expect((paid.body as Body).data.goal.saved_amount).toBe('100.00');

    const cancelled = await api()
      .patch(`/api/savings-goals/${id}`)
      .auth(alex, bearer)
      .send({ status: 'cancelled' })
      .expect(200);
    expect((cancelled.body as Body).data.status).toBe('cancelled');
  });
});
