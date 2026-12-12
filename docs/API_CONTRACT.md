# PALDO API Contract

Base URL (local): `http://localhost:8000/api`

Swagger: `http://localhost:8000/docs`. Live: `https://paldo-backend.onrender.com/api`

## Response format

Success: `{ "success": true, "data": {} }` (lists may add `meta`: `page`, `limit`, `total`, `totalPages`)

Error: `{ "success": false, "error": { "statusCode": 400, "code": "VALIDATION_ERROR", "message": "...", "fields": {} } }`

`fields` appears only for field errors. Any route can return 429 `TOO_MANY_REQUESTS`.
Protected routes need `Authorization: Bearer <access_token>`.

Money is sent as a number or a numeric string (`100` or `"100.00"`, at most 2 decimals). Money in responses is a string with 2 decimals.

## Auth endpoints

| Method and path            | Access    | Body                                                                         | Success                        | Errors                                                                                     |
| -------------------------- | --------- | ---------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| POST /auth/register        | Public    | full_name, email, username, password; optional phone, date_of_birth, address | 201 session                    | 400 or 409 VALIDATION_ERROR                                                                |
| POST /auth/login           | Public    | identity (username or email), password                                       | 200 session                    | 400 VALIDATION_ERROR, 401 INVALID_CREDENTIALS, 423 ACCOUNT_LOCKED, 403 ACCOUNT_DEACTIVATED |
| POST /auth/demo-login      | Public    | none                                                                         | 200 session                    | 404 NOT_FOUND, 423, 403                                                                    |
| POST /auth/refresh         | Public    | refresh_token                                                                | 200 session                    | 400, 401 INVALID_REFRESH_TOKEN, 423, 403                                                   |
| POST /auth/logout          | Logged in | none (any body is ignored)                                                   | 204                            | 401 UNAUTHENTICATED                                                                        |
| POST /auth/forgot-password | Public    | email                                                                        | 200 message (no email is sent) | 400 VALIDATION_ERROR                                                                       |

Session: `user`, `access_token`, `refresh_token`, `token_type`, `expires_at`

Login example: `{ "identity": "alex", "password": "<password>" }`

Every access token carries the id of the device session it belongs to (`sid`). The server checks that session on every request. When a session is ended (logout, "log out other devices", password change on another device, admin lock or deactivate), its token stops working at once with 401 `UNAUTHENTICATED`. Tokens issued before this change have no `sid` and are rejected, so everyone logs in again once.

Logout ends only the device that sent the request.

## Decisions

1. **Refresh token:** the backend supports it; the frontend does not use it yet. The frontend should store `refresh_token` and call /auth/refresh once on a 401, then retry. Until then the server's access token lifetime (`JWT_ACCESS_EXPIRES`) is set long (2 to 8 hours), and users go back to login when it ends.
2. **Field names:** request and error keys are snake_case. The frontend maps error keys such as `full_name` to `fullName`.
3. **Deposit and withdraw:** simulated cash-in and cash-out.
4. **Notifications:** supported.
5. **CORS:** `CORS_ORIGINS` lists the allowed frontend URLs (`http://localhost:3000` locally, plus the Vercel URL).
6. **Phone format:** a Philippine mobile number: `09XXXXXXXXX`, `+639XXXXXXXXX` or `639XXXXXXXXX`. Spaces, dashes and brackets are allowed while typing. It is saved as `09XXXXXXXXX`. Landline numbers are not accepted.
7. **Beneficiary and recipient account numbers:** 8 to 16 digits.
8. **Transfer one-time code (simulated):** if the server has `DEMO_OTP` set, a transfer must send `otp` equal to it (else 422 `INVALID_OTP`). If `DEMO_OTP` is not set, `otp` is accepted and ignored. No real code is sent anywhere.
9. **Wrong password on re-check routes** (deposit, withdraw, change password) returns 422 `INVALID_PASSWORD`, never 401, so the frontend is not logged out.

## Profile, users and settings (all need a login)

| Method and path                         | Access   | Body or query                                                                                 | Errors                                     |
| --------------------------------------- | -------- | --------------------------------------------------------------------------------------------- | ------------------------------------------ |
| GET /users/me (alias /me)               | Any user | none                                                                                          | 401                                        |
| PATCH /users/me (alias /me)             | Any user | full_name, email, username, phone, date_of_birth, address, avatar_url (all optional)          | 400 or 409 VALIDATION_ERROR                |
| PATCH /users/me/password                | Any user | current_password, new_password (204)                                                          | 400 VALIDATION_ERROR                       |
| POST /me/change-password                | Any user | current_password, new_password (200, returns `last_password_change`)                          | 422 INVALID_PASSWORD, 422 VALIDATION_ERROR |
| GET /users                              | Admin    | ?q, status, page, limit                                                                       | 403 FORBIDDEN                              |
| GET /users/:id                          | Admin    | none (includes accounts)                                                                      | 403, 404                                   |
| PATCH /users/:id/status                 | Admin    | status: active, locked or deactivated                                                         | 403, 404, 422 (own status)                 |
| GET /settings                           | Any user | none                                                                                          | 401                                        |
| PATCH /settings                         | Any user | any of: notifications, security, display                                                      | 400 VALIDATION_ERROR                       |
| GET, PATCH /me/notification-preferences | Any user | PATCH: any of the notification switches                                                       | 400                                        |
| GET, PATCH /me/security                 | Any user | `two_factor`, `biometric`, `login_alerts` (booleans); GET also returns `last_password_change` | 400                                        |
| GET, PATCH /me/settings                 | Any user | display preferences (theme, language and similar)                                             | 400                                        |

A new password must differ from the current one. Changing the password ends every other device's session and keeps the current device signed in.

`null` values in PATCH bodies are ignored (treated as "not sent").

A username is 4–50 letters, numbers, `_` or `.` and is saved in lower case. A username that belongs to another user returns 409 with `fields.username`. The new username works for login right away, the old one stops working, and signed-in devices stay signed in.

## Sessions (all need a login)

| Method and path                       | Access   | Success                     | Errors                                     |
| ------------------------------------- | -------- | --------------------------- | ------------------------------------------ |
| GET /sessions                         | Any user | 200 list, this device first | 401                                        |
| DELETE /sessions/:id                  | Any user | 204 (ends one other device) | 422 CURRENT_SESSION, 404 SESSION_NOT_FOUND |
| DELETE /sessions?exclude_current=true | Any user | 200 `{ "revoked": n }`      | 401                                        |

Each session has `session_id`, `device_name` (for example "Chrome on Windows"), `ip_address`, `created_at`, `expires_at`, `revoked_at` and `is_current`. To end the current device, use POST /auth/logout.

## Accounts (all need a login)

| Method and path             | Access   | Body or query                                      | Errors                                   |
| --------------------------- | -------- | -------------------------------------------------- | ---------------------------------------- |
| GET /accounts               | Customer | none                                               | 401, 403                                 |
| POST /accounts              | Customer | account_type: savings or checking (max 5 accounts) | 400, 422 UNPROCESSABLE                   |
| GET /accounts/lookup        | Customer | ?account_number=                                   | 400, 404 ACCOUNT_NOT_FOUND               |
| GET /accounts/:id           | Customer | own account only                                   | 404 NOT_FOUND                            |
| PATCH /accounts/:id/status  | Admin    | status: active, frozen or closed                   | 404, 422 (balance not zero when closing) |
| POST /accounts/:id/deposit  | Customer | see "Deposits and withdrawals"                     | 422 INVALID_PASSWORD, 404, 422           |
| POST /accounts/:id/withdraw | Customer | see "Deposits and withdrawals"                     | 422 INVALID_PASSWORD, 404, 422           |

Lookup returns `account_number`, `holder_name` and `bank` only. It does not return `account_id`.

## Beneficiaries (customers only)

| Method and path                 | Body or query                                                       | Success  | Errors                         |
| ------------------------------- | ------------------------------------------------------------------- | -------- | ------------------------------ |
| GET /beneficiaries              | optional ?q= (name or nickname)                                     | 200 list | 401, 403                       |
| POST /beneficiaries             | name, account_number (8 to 16 digits), bank_name; optional nickname | 201      | 400, 409 DUPLICATE_BENEFICIARY |
| GET /beneficiaries/:id          | own record only                                                     | 200      | 404 NOT_FOUND                  |
| PATCH or PUT /beneficiaries/:id | any of the create fields                                            | 200      | 400, 404, 409                  |
| DELETE /beneficiaries/:id       | none                                                                | 204      | 404                            |

A duplicate returns `fields.account_number`.

## Bill categories and billers (all need a login)

Every path below also works with the prefix `/admin` (for example `/admin/billers`, `/admin/bill-categories/:id`).

| Method and path                   | Access   | Body or query                                                                                            | Errors                   |
| --------------------------------- | -------- | -------------------------------------------------------------------------------------------------------- | ------------------------ |
| GET /bill-categories              | Any user | none                                                                                                     | 401                      |
| POST /bill-categories             | Admin    | name; optional icon                                                                                      | 400, 403, 409 CONFLICT   |
| PATCH or PUT /bill-categories/:id | Admin    | name, icon                                                                                               | 400, 404, 409            |
| DELETE /bill-categories/:id       | Admin    | none (204)                                                                                               | 404, 409 CATEGORY_IN_USE |
| GET /billers                      | Any user | optional ?category_id=                                                                                   | 401                      |
| GET /billers/:id                  | Any user | none                                                                                                     | 404                      |
| POST /billers                     | Admin    | category_id, name, reference_label, reference_pattern, min_amount (above 0), max_amount; optional status | 400, 403, 404            |
| PATCH /billers/:id                | Admin    | any of the create fields                                                                                 | 400, 404                 |
| DELETE /billers/:id               | Admin    | none (204)                                                                                               | 404, 409 BILLER_IN_USE   |

Biller responses include `category_name`. Customers also see inactive billers (check the `status`), and paying one returns 409 `BILLER_UNAVAILABLE`. The default category icons are ⚡ ◉ ⌁ ▣ ₱.

## Transfers (customers only)

| Method and path    | Body or query                                                                                                                                                                   | Success                  | Errors                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| POST /transfers    | source_account_id, recipient_account (8 to 16 digits), recipient_name, amount (1 to 50000); optional recipient_bank, note, beneficiary_id, recipient_account_id, otp (6 digits) | 201 `{ transaction }`    | 400 VALIDATION_ERROR, 404, 422 SAME_ACCOUNT, ACCOUNT_NOT_ACTIVE, INSUFFICIENT_FUNDS or INVALID_OTP |
| GET /transfers     | ?page, limit                                                                                                                                                                    | 200 sent transfers, meta | 400, 401, 403                                                                                      |
| GET /transfers/:id | :id is the transaction_id of your own transfer                                                                                                                                  | 200                      | 404 NOT_FOUND                                                                                      |

`recipient_bank` defaults to PALDO. Other banks are charged a 15.00 fee. For PALDO transfers, the saved recipient name is the real account holder's name. `recipient_account_id` is accepted but not used; the account number decides. `INSUFFICIENT_FUNDS` also returns `fields.amount`.

## Bill payments (customers only)

| Method and path        | Body or query                                      | Success               | Errors                                                                                                                                               |
| ---------------------- | -------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST /bill-payments    | account_id, biller_id, account_reference, amount   | 201 `{ transaction }` | 400, 404 NOT_FOUND or BILLER_NOT_FOUND, 409 BILLER_UNAVAILABLE, 422 INVALID_REFERENCE, AMOUNT_OUT_OF_RANGE, ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS |
| GET /bill-payments     | ?page, limit                                       | 200 payments, meta    | 400, 401, 403                                                                                                                                        |
| GET /bill-payments/:id | :id is the transaction_id of your own bill payment | 200                   | 404 NOT_FOUND                                                                                                                                        |

## Savings goals (customers only)

| Method and path                       | Body or query                                                                             | Success                     | Errors                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------- |
| GET /savings-goals                    | none                                                                                      | 200 list with progress      | 401, 403                                                                |
| POST /savings-goals                   | account_id, name (1 to 60), target_amount; optional target_date (after today), icon_color | 201 goal                    | 400, 404 NOT_FOUND, 422 ACCOUNT_NOT_ACTIVE                              |
| GET /savings-goals/:id                | none                                                                                      | 200 goal                    | 404                                                                     |
| PATCH /savings-goals/:id              | name, target_amount, target_date, icon_color; account_id (ignored); status: `cancelled`   | 200 goal                    | 400, 404, 422 GOAL_NOT_ACTIVE                                           |
| DELETE /savings-goals/:id             | none (cancels and refunds)                                                                | 200 cancelled goal          | 404, 422 GOAL_NOT_ACTIVE or ACCOUNT_NOT_ACTIVE                          |
| POST /savings-goals/:id/contributions | amount (at least 1); optional account_id (must be the goal's account)                     | 201 `{ transaction, goal }` | 400, 404, 422 GOAL_NOT_ACTIVE, ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS |
| GET /savings-goals/:id/contributions  | none                                                                                      | 200 transactions            | 404                                                                     |

Goals include `saved_amount` and `progress` (0 to 100). A goal completes when the saved amount reaches the target. The last contribution may exceed the target. Sending `status: "cancelled"` works like DELETE: the saved amount returns to the funding account.

## Transactions and dashboard (customers only)

| Method and path       | Body or query                                                          | Success          | Errors        |
| --------------------- | ---------------------------------------------------------------------- | ---------------- | ------------- |
| GET /transactions     | optional account_id, type, status, direction, from, to, q, page, limit | 200 transactions | 400, 401, 403 |
| GET /transactions/:id | own transaction only                                                   | 200 with details | 404 NOT_FOUND |
| GET /dashboard        | none                                                                   | 200 summary      | 401, 403      |

Without `page` and `limit`, the history returns every matching row (up to 1000) as a plain list. With them, it returns that page and `meta`.

`from` and `to` are YYYY-MM-DD and inclusive. The dashboard returns `total_balance` (closed accounts excluded), `accounts`, the 5 latest `recent_transactions` and `this_month` (`money_in`, `money_out`, `spending_by_type`). Monthly totals include savings goal movements and transfers between your own accounts.

### Transaction shape (history, details and every receipt)

Every receipt is returned as `{ "transaction": { ... } }`. History rows and details use the same transaction object:

- Base fields: `transaction_id`, `reference_no`, `account_id`, `account_number`, `type`, `direction`, `amount`, `balance_after`, `status`, `description`, `created_at`.
- Transfers add `transfer`: `recipient_name`, `recipient_account` (masked), `recipient_bank`, `recipient_account_id`, `note`.
- Bill payments add `bill_payment`: `biller_id`, `biller_name`, `category_name`, `account_reference`.
- Goal contributions add `goal_contribution`: `goal_id`, `goal_name`.

## Deposits and withdrawals (customers only, simulated)

| Method and path             | Body                                                           | Success               | Errors                                                                             |
| --------------------------- | -------------------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------- |
| POST /accounts/:id/deposit  | amount, password; optional description, method, funding_detail | 201 `{ transaction }` | 400, 404 NOT_FOUND, 422 INVALID_PASSWORD (`fields.password`) or ACCOUNT_NOT_ACTIVE |
| POST /accounts/:id/withdraw | amount, password; optional description, method, funding_detail | 201 `{ transaction }` | 400, 404, 422 INVALID_PASSWORD, ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS           |
| POST /deposits              | account_id, amount                                             | 201 `{ transaction }` | 400, 404, 422 ACCOUNT_NOT_ACTIVE                                                   |
| POST /withdrawals           | account_id, amount                                             | 201 `{ transaction }` | 400, 404, 422 ACCOUNT_NOT_ACTIVE or INSUFFICIENT_FUNDS                             |

Amount is 1 to 50,000. No real money moves. The account routes re-check the user's password and have a tighter rate limit (10 per minute).

## Notifications (any logged-in user, own records only)

| Method and path              | Body                  | Success        | Errors   |
| ---------------------------- | --------------------- | -------------- | -------- |
| GET /notifications           | none                  | 200, latest 50 | 401      |
| POST /notifications/read     | ids (1 to 50 numbers) | 204            | 400, 401 |
| POST /notifications/read-all | none                  | 204            | 401      |

Created when a user receives a PALDO transfer, pays a bill, or completes a savings goal.

## Error codes added for the frontend

`INVALID_PASSWORD`, `INVALID_OTP`, `DUPLICATE_BENEFICIARY`, `BILLER_NOT_FOUND`, `BILLER_UNAVAILABLE`, `CURRENT_SESSION`, `SESSION_NOT_FOUND`.

## Open items

- Idempotency keys: the frontend sends an `Idempotency-Key` header, but the backend does not use it yet. A double submit moves money twice.
- The frontend does not refresh expired access tokens yet.
