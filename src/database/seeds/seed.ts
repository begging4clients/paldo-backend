import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import dataSource from '../data-source';
import { accountNumber, referenceNo } from '../../common/utils/generators';

async function run() {
  await dataSource.initialize();
  const q = dataSource.createQueryRunner();
  await q.connect();

  // runs a query and returns the first row
  const one = async (sql: string, params: unknown[] = []) =>
    ((await q.query(sql, params)) as Record<string, number>[])[0];

  const already = await one(`SELECT COUNT(*)::int AS n FROM roles`);
  if (already.n > 0) {
    console.log('Database already seeded. Run npm run db:reset to start over.');
    await q.release();
    await dataSource.destroy();
    return;
  }

  await q.startTransaction();
  try {
    const rounds = Number(process.env.BCRYPT_ROUNDS) || 10;

    // 1. roles
    const customer = await one(
      `INSERT INTO roles (name, description) VALUES ('customer','Bank customer') RETURNING role_id`,
    );
    const admin = await one(
      `INSERT INTO roles (name, description) VALUES ('admin','Bank staff') RETURNING role_id`,
    );

    // 2. users (demo passwords)
    const users = [
      {
        role: admin.role_id,
        name: 'PALDO Admin',
        email: 'admin@paldo.app',
        username: 'admin',
        pw: 'Admin@12345',
        demo: false,
      },
      {
        role: customer.role_id,
        name: 'Alex Santos',
        email: 'alex@paldo.app',
        username: 'alex',
        pw: 'Demo@12345',
        demo: true,
      },
      {
        role: customer.role_id,
        name: 'Maria Santos',
        email: 'maria@paldo.app',
        username: 'maria',
        pw: 'Maria@12345',
        demo: false,
      },
    ];
    const ids: Record<string, number> = {};
    for (const u of users) {
      const row = await one(
        `INSERT INTO users (role_id, full_name, email, username, password_hash, is_demo, phone, date_of_birth)
         VALUES ($1,$2,$3,$4,$5,$6,'09171234567','1998-05-14') RETURNING user_id`,
        [
          u.role,
          u.name,
          u.email,
          u.username,
          await bcrypt.hash(u.pw, rounds),
          u.demo,
        ],
      );
      ids[u.username] = row.user_id;
      await q.query(
        `INSERT INTO notification_preferences (user_id) VALUES ($1)`,
        [row.user_id],
      );
      await q.query(
        `INSERT INTO security_settings (user_id, last_password_change) VALUES ($1, now())`,
        [row.user_id],
      );
      await q.query(`INSERT INTO user_settings (user_id) VALUES ($1)`, [
        row.user_id,
      ]);
    }

    // 3. accounts, each with an opening deposit so history matches balance
    const accounts = [
      {
        user: 'alex',
        number: accountNumber(),
        type: 'savings',
        balance: '48250.75',
      },
      {
        user: 'alex',
        number: accountNumber(),
        type: 'checking',
        balance: '12000.00',
      },
      // same number as the frontend's mock lookup
      {
        user: 'maria',
        number: '1024783456001234',
        type: 'savings',
        balance: '15000.00',
      },
    ];
    for (const a of accounts) {
      const acc = await one(
        `INSERT INTO accounts (user_id, account_number, account_type, balance)
         VALUES ($1,$2,$3,$4) RETURNING account_id`,
        [ids[a.user], a.number, a.type, a.balance],
      );
      await q.query(
        `INSERT INTO transactions (reference_no, account_id, type, direction, amount, balance_after, status, description)
         VALUES ($1,$2,'deposit','credit',$3,$3,'completed','Opening balance')`,
        [referenceNo(), acc.account_id, a.balance],
      );
    }

    // 4. bill categories and billers
    const cats = [
      ['Electricity', 'zap'],
      ['Water', 'droplet'],
      ['Internet', 'wifi'],
      ['Mobile Load', 'smartphone'],
    ];
    const catId: Record<string, number> = {};
    for (const [name, icon] of cats) {
      const c = await one(
        `INSERT INTO bill_categories (name, icon) VALUES ($1,$2) RETURNING category_id`,
        [name, icon],
      );
      catId[name] = c.category_id;
    }
    const billers = [
      [
        'Electricity',
        'Meralco',
        'Customer Account Number',
        '^\\d{10}$',
        '1.00',
        '100000.00',
      ],
      [
        'Water',
        'Maynilad',
        'Contract Account Number',
        '^\\d{8}$',
        '1.00',
        '50000.00',
      ],
      [
        'Water',
        'Manila Water',
        'Contract Account Number',
        '^\\d{9}$',
        '1.00',
        '50000.00',
      ],
      [
        'Internet',
        'PLDT Home',
        'Account Number',
        '^\\d{10}$',
        '1.00',
        '50000.00',
      ],
      [
        'Internet',
        'Converge',
        'Account Number',
        '^\\d{13}$',
        '1.00',
        '50000.00',
      ],
      [
        'Mobile Load',
        'Globe',
        'Mobile Number',
        '^09\\d{9}$',
        '10.00',
        '1000.00',
      ],
      [
        'Mobile Load',
        'Smart',
        'Mobile Number',
        '^09\\d{9}$',
        '10.00',
        '1000.00',
      ],
    ];
    for (const [cat, name, label, pattern, min, max] of billers) {
      await q.query(
        `INSERT INTO billers (category_id, name, reference_label, reference_pattern, min_amount, max_amount)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [catId[cat], name, label, pattern, min, max],
      );
    }

    await q.commitTransaction();
    console.log('Seed complete.');
  } catch (e) {
    await q.rollbackTransaction();
    throw e;
  } finally {
    await q.release();
    await dataSource.destroy();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
