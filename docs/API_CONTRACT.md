# PALDO API Contract

Base URL (local): `http://localhost:8000/api`

## Response format

Success: `{ "success": true, "data": {} }`

Error: `{ "success": false, "error": { "statusCode": 400, "code": "VALIDATION_ERROR", "message": "...", "fields": {} } }`

`fields` appears only for field errors. Any route can return 429 `TOO_MANY_REQUESTS`.
Protected routes need `Authorization: Bearer <access_token>`.

## Auth endpoints

| Method and path            | Access    | Body                                                                         | Success                        | Errors                                                                                     |
| -------------------------- | --------- | ---------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| POST /auth/register        | Public    | full_name, email, username, password; optional phone, date_of_birth, address | 201 session                    | 400 or 409 VALIDATION_ERROR                                                                |
| POST /auth/login           | Public    | identity, password                                                           | 200 session                    | 400 VALIDATION_ERROR, 401 INVALID_CREDENTIALS, 423 ACCOUNT_LOCKED, 403 ACCOUNT_DEACTIVATED |
| POST /auth/demo-login      | Public    | none                                                                         | 200 session                    | 404 NOT_FOUND, 423, 403                                                                    |
| POST /auth/refresh         | Public    | refresh_token                                                                | 200 session                    | 400, 401 INVALID_REFRESH_TOKEN, 423, 403                                                   |
| POST /auth/logout          | Logged in | optional refresh_token (none = all devices)                                  | 204                            | 401 UNAUTHENTICATED                                                                        |
| POST /auth/forgot-password | Public    | email                                                                        | 200 message (no email is sent) | 400 VALIDATION_ERROR                                                                       |

Session: `user`, `access_token`, `refresh_token`, `token_type`, `expires_at`

Login example: `{ "identity": "alex", "password": "<password>" }`

## Decisions (Nov 30, 2026)

1. **Refresh token:** the backend supports it; the frontend does not use it yet. Local access tokens last 8 hours. The frontend should store `refresh_token` and call /auth/refresh once on a 401, then retry.
2. **Field names:** request and error keys are snake_case. The frontend should map error keys `full_name` to `fullName` and `date_of_birth` to `dateOfBirth`.
3. **Deposit and withdraw:** supported as simulated cash-in and cash-out.
4. **Notifications:** supported.
5. **CORS:** `http://localhost:3000` locally; the deployed frontend URL is still needed.
6. **Phone format:** `09xxxxxxxxx` (11 digits).

## Open items

- Access token lifetime on the live server (default 15 minutes logs users out until the frontend refreshes tokens).
- Deployed frontend URL.

## Profile, users and settings (all need a login)

| Method and path             | Access   | Body or query                                                              | Errors                      |
| --------------------------- | -------- | -------------------------------------------------------------------------- | --------------------------- |
| GET /users/me (alias /me)   | Any user | none                                                                       | 401                         |
| PATCH /users/me (alias /me) | Any user | full_name, email, phone, date_of_birth, address, avatar_url (all optional) | 400 or 409 VALIDATION_ERROR |
| PATCH /users/me/password    | Any user | current_password, new_password (returns 204, logs out refresh sessions)    | 400 VALIDATION_ERROR        |
| GET /users                  | Admin    | ?q, status, page, limit                                                    | 403 FORBIDDEN               |
| GET /users/:id              | Admin    | none (includes accounts)                                                   | 403, 404                    |
| PATCH /users/:id/status     | Admin    | status: active, locked or deactivated                                      | 403, 404, 422 (own status)  |
| GET /settings               | Any user | none                                                                       | 401                         |
| PATCH /settings             | Any user | any of: notifications, security, display                                   | 400 VALIDATION_ERROR        |

## Accounts (all need a login)

| Method and path            | Access   | Body or query                                      | Errors                                   |
| -------------------------- | -------- | -------------------------------------------------- | ---------------------------------------- |
| GET /accounts              | Customer | none                                               | 401, 403                                 |
| POST /accounts             | Customer | account_type: savings or checking (max 5 accounts) | 400, 422 UNPROCESSABLE                   |
| GET /accounts/lookup       | Customer | ?account_number=                                   | 400, 404 ACCOUNT_NOT_FOUND               |
| GET /accounts/:id          | Customer | own account only                                   | 404 NOT_FOUND                            |
| PATCH /accounts/:id/status | Admin    | status: active, frozen or closed                   | 404, 422 (balance not zero when closing) |

Lookup returns `account_number`, `holder_name` and `bank` only. It does not return `account_id`.

## Beneficiaries (customers only)

| Method and path           | Body or query                                      | Success  | Errors                      |
| ------------------------- | -------------------------------------------------- | -------- | --------------------------- |
| GET /beneficiaries        | optional ?q= (name or nickname)                    | 200 list | 401, 403                    |
| POST /beneficiaries       | name, account_number, bank_name; optional nickname | 201      | 400, 409 BENEFICIARY_EXISTS |
| GET /beneficiaries/:id    | own record only                                    | 200      | 404 NOT_FOUND               |
| PATCH /beneficiaries/:id  | any of the create fields                           | 200      | 400, 404, 409               |
| DELETE /beneficiaries/:id | none                                               | 204      | 404                         |

## Bill categories and billers (all need a login)

| Method and path             | Access   | Body or query                                                                                  | Errors                   |
| --------------------------- | -------- | ---------------------------------------------------------------------------------------------- | ------------------------ |
| GET /bill-categories        | Any user | none                                                                                           | 401                      |
| POST /bill-categories       | Admin    | name; optional icon                                                                            | 400, 403, 409 CONFLICT   |
| PATCH /bill-categories/:id  | Admin    | name, icon                                                                                     | 400, 404, 409            |
| DELETE /bill-categories/:id | Admin    | none (204)                                                                                     | 404, 409 CATEGORY_IN_USE |
| GET /billers                | Any user | optional ?category_id=                                                                         | 401                      |
| GET /billers/:id            | Any user | none                                                                                           | 404                      |
| POST /billers               | Admin    | category_id, name, reference_label, reference_pattern, min_amount, max_amount; optional status | 400, 403, 404            |
| PATCH /billers/:id          | Admin    | any of the create fields                                                                       | 400, 404                 |
| DELETE /billers/:id         | Admin    | none (204)                                                                                     | 404, 409 BILLER_IN_USE   |

Customers see only active billers.

## Transfers (customers only)

| Method and path    | Body or query                                                                                                            | Success                  | Errors                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| POST /transfers    | source_account_id, recipient_account, recipient_name, amount (1 to 50000); optional recipient_bank, note, beneficiary_id | 201 receipt              | 400 VALIDATION_ERROR, 404 NOT_FOUND or ACCOUNT_NOT_FOUND, 422 SAME_ACCOUNT, ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS |
| GET /transfers     | ?page, limit                                                                                                             | 200 sent transfers, meta | 400, 401, 403                                                                                                        |
| GET /transfers/:id | :id is the transaction_id of your own transfer                                                                           | 200                      | 404 NOT_FOUND                                                                                                        |

`recipient_bank` defaults to PALDO. Other banks are charged a 15.00 fee. For PALDO transfers, the saved recipient name is the real account holder's name.

## Bill payments (customers only)

| Method and path        | Body or query                                      | Success            | Errors                                                                                                                    |
| ---------------------- | -------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| POST /bill-payments    | account_id, biller_id, account_reference, amount   | 201 receipt        | 400 VALIDATION_ERROR, 404 NOT_FOUND, 422 INVALID_REFERENCE, AMOUNT_OUT_OF_RANGE, ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS |
| GET /bill-payments     | ?page, limit                                       | 200 payments, meta | 400, 401, 403                                                                                                             |
| GET /bill-payments/:id | :id is the transaction_id of your own bill payment | 200                | 404 NOT_FOUND                                                                                                             |

## Savings goals (customers only)

| Method and path                       | Body or query                                                     | Success                   | Errors                                                                  |
| ------------------------------------- | ----------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------- |
| GET /savings-goals                    | none                                                              | 200 list with progress    | 401, 403                                                                |
| POST /savings-goals                   | account_id, name, target_amount; optional target_date, icon_color | 201 goal                  | 400, 404 NOT_FOUND, 422 ACCOUNT_NOT_ACTIVE                              |
| GET /savings-goals/:id                | none                                                              | 200 goal                  | 404                                                                     |
| PATCH /savings-goals/:id              | name, target_amount, target_date, icon_color                      | 200 goal                  | 400, 404, 422 GOAL_NOT_ACTIVE                                           |
| DELETE /savings-goals/:id             | none (cancels and refunds)                                        | 200 cancelled goal        | 404, 422 GOAL_NOT_ACTIVE or ACCOUNT_NOT_ACTIVE                          |
| POST /savings-goals/:id/contributions | amount (at least 1)                                               | 201 contribution and goal | 400, 404, 422 GOAL_NOT_ACTIVE, ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS |
| GET /savings-goals/:id/contributions  | none                                                              | 200 transactions          | 404                                                                     |

Goals include `saved_amount` and `progress` (0 to 100). A goal completes when the saved amount reaches the target. The last contribution may exceed the target. Cancelling returns the saved amount to the funding account.

## Transactions and dashboard (customers only)

| Method and path       | Body or query                                                          | Success                | Errors        |
| --------------------- | ---------------------------------------------------------------------- | ---------------------- | ------------- |
| GET /transactions     | optional account_id, type, status, direction, from, to, q, page, limit | 200 transactions, meta | 400, 401, 403 |
| GET /transactions/:id | own transaction only                                                   | 200 with details       | 404 NOT_FOUND |
| GET /dashboard        | none                                                                   | 200 summary            | 401, 403      |

`from` and `to` are YYYY-MM-DD and inclusive. The dashboard returns `total_balance` (closed accounts excluded), `accounts`, the 5 latest `recent_transactions` and `this_month` (`money_in`, `money_out`, `spending_by_type`). Monthly totals include savings goal movements and transfers between your own accounts.

## Deposits and withdrawals (customers only, simulated)

| Method and path   | Body               | Success              | Errors                                                           |
| ----------------- | ------------------ | -------------------- | ---------------------------------------------------------------- |
| POST /deposits    | account_id, amount | 201 cash-in receipt  | 400, 404 NOT_FOUND, 422 ACCOUNT_NOT_ACTIVE                       |
| POST /withdrawals | account_id, amount | 201 cash-out receipt | 400, 404 NOT_FOUND, 422 ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS |

Amount is 1 to 50,000. No real money moves. The receipt has `transaction_id`, `reference_no`, `account_id`, `type`, `amount`, `balance_after`, `status` and `created_at`.

## Notifications (any logged-in user, own records only)

| Method and path              | Body                  | Success        | Errors   |
| ---------------------------- | --------------------- | -------------- | -------- |
| GET /notifications           | none                  | 200, latest 50 | 401      |
| POST /notifications/read     | ids (1 to 50 numbers) | 204            | 400, 401 |
| POST /notifications/read-all | none                  | 204            | 401      |

Created when a user receives a PALDO transfer, pays a bill, or completes a savings goal.
