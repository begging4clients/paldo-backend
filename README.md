# PALDO Digital Banking: Backend

REST API for the PALDO digital banking system (ITE 18 Final Project). Built with NestJS, TypeORM and PostgreSQL.

- Live API: https://paldo-backend.onrender.com/api
- Swagger (interactive docs): https://paldo-backend.onrender.com/docs
- Frontend: https://github.com/chin-cyber06/PALDO-digital-banking-system (Nuxt 4)

The live server runs on Render's free plan. It goes to sleep after about 15 minutes without traffic, so the first request after a quiet period can take 30 to 60 seconds.

## Features

- Register, login, refresh tokens, logout per device, and a list of active devices (sessions)
- Accounts (savings and checking), account lookup, admin freeze or close
- Transfers between accounts and to other banks, with a simulated one-time code
- Simulated deposits and withdrawals that re-check the user's password
- Bill categories, billers and bill payments
- Beneficiaries
- Savings goals with contributions and refunds when cancelled
- Transaction history, dashboard summary and notifications
- Profile, security, notification and display settings
- Admin user management (list, lock, deactivate) and biller and category management

## Tech stack

| Part      | Choice                                                                     |
| --------- | -------------------------------------------------------------------------- |
| Framework | NestJS 11 (TypeScript)                                                     |
| Database  | PostgreSQL 18 with TypeORM 0.3 (migrations, 16 tables)                     |
| Auth      | JWT access token (carries the device session id) and refresh token, bcrypt |
| Security  | helmet, CORS allow-list, rate limiting, input validation                   |
| Docs      | Swagger at `/docs`, Postman collection                                     |
| Tests     | Jest (unit) and supertest (end to end)                                     |
| Hosting   | Render (web service and PostgreSQL)                                        |

## Run it locally

You need Node 24 and PostgreSQL.

1. Install the packages:

   ```bash
   npm install
   ```

2. Create two empty databases, for example `paldo` (development) and `paldo_test` (tests only).

3. Copy `.env.example` to `.env` and fill it in. Use a long random value for `JWT_ACCESS_SECRET`. Never commit `.env`.

   | Variable             | Meaning                                                                                         |
   | -------------------- | ----------------------------------------------------------------------------------------------- |
   | `PORT`               | Server port (8000)                                                                              |
   | `DATABASE_URL`       | PostgreSQL connection string                                                                    |
   | `DB_SSL`             | `true` on Render, `false` locally                                                               |
   | `JWT_ACCESS_SECRET`  | Secret for signing access tokens                                                                |
   | `JWT_ACCESS_EXPIRES` | Access token lifetime (for example `8h`)                                                        |
   | `REFRESH_TOKEN_DAYS` | Refresh token lifetime in days                                                                  |
   | `BCRYPT_ROUNDS`      | Password hashing cost                                                                           |
   | `CORS_ORIGINS`       | Allowed frontend addresses, comma separated, no spaces                                          |
   | `DEMO_OTP`           | Simulated transfer code. If set, transfers must send this code. Leave empty to accept any code. |

4. Create the tables and demo data:

   ```bash
   npm run db:reset
   ```

   This drops everything in the database named by `DATABASE_URL`, runs the migrations and seeds the demo data. The demo users are `admin`, `alex` and `maria`. Their passwords are in `src/database/seeds/seed.ts`.

5. Start the server:

   ```bash
   npm run start:dev
   ```

   The API is at `http://localhost:8000/api` and Swagger at `http://localhost:8000/docs`.

## Scripts

| Command                    | What it does                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run start:dev`        | Start with auto-reload                                                                          |
| `npm run build`            | Compile to `dist/`                                                                              |
| `npm run start:prod`       | Run the compiled app                                                                            |
| `npm run db:reset`         | Drop, migrate and seed the database in `DATABASE_URL`                                           |
| `npm run migration:run`    | Apply new migrations                                                                            |
| `npm run migration:revert` | Undo the last migration                                                                         |
| `npm test`                 | Unit tests                                                                                      |
| `npm run test:e2e`         | End to end tests (uses `.env.test` and the `paldo_test` database, which is erased on every run) |
| `npm run format`           | Format the code                                                                                 |

For `npm run test:e2e`, `.env.test` must point at `paldo_test` and contain `DEMO_OTP=` (empty). Make sure `DATABASE_URL` is not set in your shell, because the tests erase whatever database it names.

## API

- Full list of routes, request bodies, responses and error codes: [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)
- Machine readable: [`docs/openapi.json`](docs/openapi.json) and Swagger at `/docs`
- Postman collection: [`docs/PALDO.postman_collection.json`](docs/PALDO.postman_collection.json). Import it and run it in the Collection Runner against a local server with `DEMO_OTP=123456`.

Every response uses the same envelope:

```json
{ "success": true, "data": {} }
{ "success": false, "error": { "statusCode": 422, "code": "INVALID_OTP", "message": "...", "fields": {} } }
```

Money is stored as `DECIMAL(15,2)`, calculated in whole centavos, and returned as strings with two decimals. Transfers, bill payments, deposits and goal contributions lock the accounts they touch inside a database transaction.

## Project structure

```
src/
  common/       guards, decorators, filters, interceptors, shared helpers
  config/       typeorm configuration
  database/     data source, migrations, seed
  modules/      accounts, auth, beneficiaries, bills, dashboard, health,
                notifications, savings-goals, settings, transactions,
                transfers, users
test/           end to end tests
docs/           API contract, OpenAPI file, Postman collection, evidence screenshots
```

## Deployment

Render builds with `npm ci --include=dev && npm run build` and starts with `npm run migration:run:prod && npm run start:prod`, so new migrations run on every deploy. Render deploys the `main` branch.

## Known limitations

- Transfer one-time codes are simulated (`DEMO_OTP`). No real code is sent.
- Deposits and withdrawals are simulated. No real money moves.
- Idempotency keys are not implemented, so a double submit moves money twice.
- There is no automatic lockout after repeated failed logins (login is rate limited).
- Notification preferences are stored but not applied when notifications are created.
- The frontend does not refresh expired access tokens, so users log in again when the token ends.

## Authors

Dea Atega  |   Stu Brycir RH Monding
