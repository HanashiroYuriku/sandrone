# API Contract

The HTTP contract this frontend expects from a backend. It is the contract of the
**ayaka** reference backend (Go), and any other backend paired with the template should
implement it as written here. The mock API in `src/mocks/` and `src/features/*/mock-handlers.ts`
follows it too, so the app behaves the same against the mock and a real server.

Sections marked **Template extension** are not in ayaka yet. The frontend works without
them, but uses them when present.

## 1. Basics

| Topic       | Rule                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------- |
| Base URL    | `NEXT_PUBLIC_API_BASE_URL`, default `http://localhost:8000/api/v1`. Paths below are relative to it. |
| Format      | JSON in and out, `Content-Type: application/json`, UTF-8.                                           |
| Field names | `camelCase` in bodies, query params and responses.                                                  |
| Dates       | ISO 8601 strings in UTC, e.g. `2026-12-01T08:30:00Z`.                                               |
| IDs         | Strings (UUIDs or other opaque values). Never assume they are numbers.                              |
| Money       | Numbers in the currency's major unit (rupiah), never formatted strings.                             |
| Request ID  | The server reads `X-Request-ID` (or makes one), returns it as a header and as `requestId`.          |
| Language    | The client sends `Accept-Language` (`en` or `id`). Translating messages is optional.                |

## 2. Response envelope

Every response, success or error, has the same shape:

```json
{
  "status": "SUCCESS",
  "message": "Login successful",
  "data": {},
  "meta": {},
  "errorField": {},
  "requestId": "4f1c…"
}
```

| Field        | When                                                                      |
| ------------ | ------------------------------------------------------------------------- |
| `status`     | Always. `SUCCESS`, or one of the error kinds below.                       |
| `message`    | Always. Human-readable; shown to the user on errors.                      |
| `data`       | Success with a body: an object, or an array for lists. Omitted otherwise. |
| `meta`       | Paginated lists only (section 4).                                         |
| `errorField` | Validation errors only (section 3).                                       |
| `requestId`  | Recommended on every response, for support and logs.                      |

Actions without a result (logout, password reset…) return `200` with `status`, `message`
and no `data`. `204 No Content` is also accepted.

## 3. Errors

The HTTP status and `status` kind always agree:

| HTTP | `status`               | Typical cause                             |
| ---- | ---------------------- | ----------------------------------------- |
| 400  | `BAD_REQUEST`          | Malformed body, invalid or expired token  |
| 401  | `UNAUTHORIZED`         | Missing, invalid or expired access token  |
| 403  | `FORBIDDEN`            | Signed in, but not allowed                |
| 404  | `DATA_NOT_FOUND`       | Unknown resource or route                 |
| 405  | `METHOD_NOT_ALLOWED`   |                                           |
| 409  | `DATA_CONFLICT`        | Duplicate (email, username, SKU…)         |
| 413  | `PAYLOAD_TOO_LARGE`    |                                           |
| 422  | `UNPROCESSABLE_ENTITY` | Field validation failed, see `errorField` |
| 429  | `TOO_MANY_REQUESTS`    | Rate limited                              |
| 500  | `SERVER_ERROR`         | Never leak internals in `message`         |
| 503  | `SERVICE_UNAVAILABLE`  | Dependency down                           |

**Validation (422)**: `errorField` is a flat map from the request's field name to one
message. Nested fields use dots: `lines.0.quantity`.

```json
{
  "status": "UNPROCESSABLE_ENTITY",
  "message": "Validation failed",
  "errorField": { "email": "Email must be a valid email address" },
  "requestId": "4f1c…"
}
```

**Template extension, `code`**: an optional finer reason next to `status`, e.g.
`INVALID_CREDENTIALS`, `INVALID_TOKEN`, `OUT_OF_STOCK`. The client uses `code` when
present and `status` otherwise, so screens can react to specific failures.

How the client reads errors: `src/lib/api-client.ts` (`normalizeErrorBody`). It turns
every error into an `ApiError` with `status`, `code`, `message` and `fieldErrors`, and
forms put `fieldErrors` on their fields (`applyServerErrors` in `src/lib/form.ts`).

## 4. Lists and pagination

Request (`src/lib/list-query.ts`):

```
GET /items?page=2&pageSize=20&search=kopi&sort=-updatedAt,name&status=active,draft
```

| Param      | Meaning                                                                        |
| ---------- | ------------------------------------------------------------------------------ |
| `page`     | 1-based page number. Default 1.                                                |
| `pageSize` | Rows per page. Default 10; the server sets a maximum.                          |
| `search`   | **Template extension.** Free-text search; the endpoint decides which fields.   |
| `sort`     | **Template extension.** Comma-separated fields, `-` prefix for descending.     |
| `<field>`  | **Template extension.** Filter: comma-separated allowed values for that field. |

Unknown sort fields and filters are ignored, not errors.

Response:

```json
{
  "status": "SUCCESS",
  "message": "OK",
  "data": [{ "id": "…" }],
  "meta": {
    "totalRecords": 128,
    "totalPages": 7,
    "currentPage": 2,
    "pageSize": 20,
    "hasNext": true,
    "hasPrevious": true
  }
}
```

Schema: `paginatedSchema(item)` in `src/lib/schemas.ts`.

## 5. Authentication

Bearer tokens (`NEXT_PUBLIC_AUTH_MODE=bearer`, the default):

- **Access token**: sent as `Authorization: Bearer <token>`. Ayaka uses a JWT (HS256,
  15 minutes), but the frontend treats it as opaque and never decodes it.
- **Refresh token**: opaque, long-lived (7 days in ayaka) and **rotating**: every refresh
  returns a new one and revokes the old. Reusing a spent refresh token must fail with 401.
- On a 401 the client calls `/auth/refresh` once (concurrent requests share it), retries,
  and signs the user out if the refresh fails.

Cookie mode (`NEXT_PUBLIC_AUTH_MODE=cookie`) is also supported: the server sets httpOnly
cookies on login and refresh, `data` may be omitted from those responses, and requests go
with `credentials: "include"`.

### Endpoints

| Method | Path                    | Auth   | Body                                          | `data`          |
| ------ | ----------------------- | ------ | --------------------------------------------- | --------------- |
| POST   | `/auth/register`        | –      | `{ username, email, displayName?, password }` | user            |
| POST   | `/auth/login`           | –      | `{ email, password }`                         | tokens          |
| POST   | `/auth/refresh`         | –      | `{ refreshToken }`                            | tokens          |
| POST   | `/auth/logout`          | –      | `{ refreshToken }`                            | –               |
| POST   | `/auth/logout-all`      | Bearer | –                                             | –               |
| PUT    | `/auth/password`        | Bearer | `{ currentPassword, newPassword }`            | –               |
| POST   | `/auth/password/forgot` | –      | `{ email }`                                   | –               |
| POST   | `/auth/password/reset`  | –      | `{ token, newPassword }`                      | –               |
| POST   | `/auth/email/verify`    | –      | `{ token }`                                   | –               |
| POST   | `/auth/email/resend`    | –      | `{ email }`                                   | –               |
| GET    | `/users/me`             | Bearer | –                                             | user            |
| GET    | `/users`                | Admin  | `?page&pageSize`                              | user[] + `meta` |

Tokens (`login`, `refresh`):

```json
{
  "accessToken": "eyJ…",
  "refreshToken": "b1c2…",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "accessExpiresAt": "2026-12-01T08:45:00Z",
  "refreshExpiresAt": "2026-12-08T08:30:00Z"
}
```

Login returns tokens only; the frontend then calls `GET /users/me` for the user.

User:

```json
{
  "id": "…",
  "username": "yuriku",
  "email": "manager@seleniasync.com",
  "displayName": "Yuriku",
  "role": "manager",
  "emailVerified": true,
  "createdAt": "2026-02-10T08:00:00Z"
}
```

**Template extensions on the user**, all optional:

| Field         | Use                                                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `permissions` | `resource.action` strings (`items.read`, `items.*`, `*`). Without it, the frontend maps `role` through `src/config/roles.ts`. |
| `tenants`     | `[{ id, name }]` the user may switch between, for multi-tenant apps.                                                          |
| `avatarUrl`   | Absolute image URL.                                                                                                           |

Security rules:

- `forgot` and `resend` always succeed, whether or not the email exists.
- Reset and verification tokens are single-use and expire (ayaka: 30 minutes for reset).
- Emails link to the frontend: `FRONTEND_URL/reset-password?token=…` and
  `FRONTEND_URL/verify-email?token=…`.
- Changing or resetting the password should revoke the user's refresh tokens.

Schemas and mapping: `src/features/auth/schemas.ts` (`apiUserSchema`, `toAuthUser`).

## 6. Authorization

The frontend hides what a user may not do, but **the backend enforces every rule**. A
request without the right permission gets `403 FORBIDDEN`, even if the UI would never send it.

Roles used by the reference modules (`src/config/roles.ts`):

| Role      | Permissions                                 |
| --------- | ------------------------------------------- |
| `admin`   | `*`                                         |
| `manager` | `dashboard.read`, `items.*`, `kiosk.access` |
| `cashier` | `kiosk.access`, `items.read`                |
| `user`    | `dashboard.read`, `items.read`              |

## 7. Multi-tenancy (template extension)

With `NEXT_PUBLIC_MULTI_TENANT=true` every request carries `X-Tenant-ID` with the tenant
chosen in the switcher. The backend checks that the user belongs to that tenant and scopes
all data to it. Single-tenant backends ignore the header.

## 8. Reference modules (template extension)

The demo screens use these endpoints. A project keeps the ones it needs.

| Method | Path                 | Permission       | Notes                                              |
| ------ | -------------------- | ---------------- | -------------------------------------------------- |
| GET    | `/items`             | `items.read`     | List (section 4); filters `status`, `category`     |
| GET    | `/items/:id`         | `items.read`     |                                                    |
| POST   | `/items`             | `items.create`   | 201; 409 for a duplicate SKU                       |
| PATCH  | `/items/:id`         | `items.update`   |                                                    |
| DELETE | `/items/:id`         | `items.delete`   |                                                    |
| POST   | `/items/bulk-delete` | `items.delete`   | `{ ids: [] }`                                      |
| GET    | `/kiosk/products`    | `kiosk.access`   | Sellable products                                  |
| POST   | `/orders`            | `kiosk.access`   | 201; honours `Idempotency-Key`, accepts `placedAt` |
| GET    | `/dashboard/summary` | `dashboard.read` | `?range=7d\|30d\|90d`                              |

**`Idempotency-Key`**: a repeated `POST /orders` with the same key returns the first
order instead of creating a second one, so a retried or queued sale is never charged
twice. **`placedAt`**: the time a sale was made, for sales sent late from the offline queue.

## 9. CORS

For a frontend on another origin, the backend allows:

- the frontend origin (e.g. `http://localhost:3000`), never `*` with credentials;
- methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`;
- headers `Authorization, Content-Type, Accept-Language, X-Request-ID, X-Tenant-ID, Idempotency-Key`;
- exposed header `X-Request-ID`;
- credentials, in cookie mode.

## 10. Checklist for a new backend

- [ ] Envelope on every response, including 404 and 500 from the framework itself.
- [ ] `errorField` on 422, keyed by the request's field names.
- [ ] Endpoints and bodies of section 5; login returns tokens only; `/users/me` returns the user.
- [ ] Rotating refresh tokens; a spent one returns 401.
- [ ] List params and `meta` of section 4.
- [ ] 403 for missing permissions on every endpoint.
- [ ] CORS of section 9.
- [ ] Run the frontend with `NEXT_PUBLIC_ENABLE_MOCK_API=false` and sign in, browse, reset a password.
