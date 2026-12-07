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

  // another device for the same user (alex is the demo user, and demo login
  // is not limited to 5 per minute like the normal login)
  const otherDevice = async () => {
    const res = await api().post('/api/auth/demo-login').expect(200);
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

  it('lists sessions with the current one first', async () => {
    const res = await api().get('/api/sessions').auth(alex, bearer).expect(200);
    const rows = (res.body as Body).data;
    expect(rows[0].is_current).toBe(true);
    expect(typeof rows[0].device_name).toBe('string');
  });

  it('ends one other device at once', async () => {
    const other = await otherDevice();
    await api().get('/api/accounts').auth(other, bearer).expect(200);

    const list = await api()
      .get('/api/sessions')
      .auth(other, bearer)
      .expect(200);
    const otherId = (list.body as Body).data[0].session_id as number;

    await api()
      .delete(`/api/sessions/${otherId}`)
      .auth(alex, bearer)
      .expect(204);
    await api().get('/api/accounts').auth(other, bearer).expect(401);
  });

  it('refuses to end the current session from the list', async () => {
    const list = await api()
      .get('/api/sessions')
      .auth(alex, bearer)
      .expect(200);
    const mine = (list.body as Body).data[0].session_id as number;
    const res = await api()
      .delete(`/api/sessions/${mine}`)
      .auth(alex, bearer)
      .expect(422);
    expect((res.body as Body).error.code).toBe('CURRENT_SESSION');
  });

  it('returns 404 for an unknown session', async () => {
    const res = await api()
      .delete('/api/sessions/999999')
      .auth(alex, bearer)
      .expect(404);
    expect((res.body as Body).error.code).toBe('SESSION_NOT_FOUND');
  });

  it('logs out only the device that logs out', async () => {
    const first = await otherDevice();
    const second = await otherDevice();
    await api().post('/api/auth/logout').auth(first, bearer).expect(204);
    await api().get('/api/accounts').auth(first, bearer).expect(401);
    await api().get('/api/accounts').auth(second, bearer).expect(200);
  });

  it('keeps this device signed in when the password changes', async () => {
    const other = await otherDevice();
    await api()
      .post('/api/me/change-password')
      .auth(alex, bearer)
      .send({ current_password: 'Demo@12345', new_password: 'Demo@54321' })
      .expect(200);
    await api().get('/api/accounts').auth(alex, bearer).expect(200);
    await api().get('/api/accounts').auth(other, bearer).expect(401);

    // put the original password back
    await api()
      .post('/api/me/change-password')
      .auth(alex, bearer)
      .send({ current_password: 'Demo@54321', new_password: 'Demo@12345' })
      .expect(200);
  });

  // keep this one last: it also ends alex's main session used by the tests above
  it('ends all other devices', async () => {
    const keep = await otherDevice();
    const gone = await otherDevice();
    const res = await api()
      .delete('/api/sessions')
      .auth(keep, bearer)
      .query({ exclude_current: true })
      .expect(200);
    expect((res.body as Body).data.revoked).toBeGreaterThanOrEqual(1);
    await api().get('/api/accounts').auth(keep, bearer).expect(200);
    await api().get('/api/accounts').auth(gone, bearer).expect(401);
  });
});
