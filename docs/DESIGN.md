# Implemented architecture and API design

## The product

Seven workspace modules demonstrate distinct role and plan permissions. Basic starts with Tasks, Notes and Members. Team starts with all seven, with Activity reserved for tenant admins. Atlas Studio subscribes to Team with Projects enabled. Birch Labs subscribes to Basic with Projects disabled. Both own seeded projects. A Super Admin can turn a plan feature on or off, or move a tenant to a different plan. Tenant admins manage their own projects. Standard tenant users can read them. Billing, invitations and impersonation are outside the selected product scope.

The brief permits SQL or NoSQL and several tenant identification strategies. This design chooses shared PostgreSQL tables, tenant ID scoping, Express/TypeScript and a React/Vite client. Use one API service and a database connection pool. Two repositories match the email's request.

## Data model

| Table | Keys and important columns | Reason |
| --- | --- | --- |
| plans | UUID id PK, unique name | Each subscription plan has one identity across all subscribers. |
| features | text key PK, label | Seven stable feature keys are shared between server and UI. |
| plan_features | plan_id FK, feature_key FK, enabled boolean, PK (plan_id, feature_key) | A plan has many features and each feature can appear on many plans. Missing entitlement means disabled. |
| tenants | UUID id PK, unique slug, name, plan_id FK | Each tenant has one current subscription. Index plan_id for subscriber lookup. |
| users | UUID id PK, tenant_id nullable FK, unique normalized email, password_hash, role | A check constraint pairs super_admin with NULL tenant_id and tenant_admin/tenant_user with a required tenant_id. Index tenant_id. |
| projects | UUID id PK, tenant_id required FK, title, created_at, updated_at | Ownership is immutable. Index (tenant_id, created_at DESC, id DESC) for stable tenant lists. |
| tasks, notes, milestones, bookmarks | UUID id PK, tenant_id required FK plus module fields | Each module is tenant-scoped and indexed for its list order. Notes use a composite foreign key to keep the author in the same tenant. |
| activity | UUID id PK, tenant_id and feature key FKs, action, created_at | Database triggers capture workspace mutations; API reads remain tenant- and entitlement-filtered. |

Foreign keys preserve valid assignments. Restrict deletion of referenced plans. Allow only the three defined roles. Normalize email at login and enforce canonical lowercase in storage. Require a trimmed title of 1–120 characters in both validation and the database. Keep the demo seed repeatable using stable identifiers and explicit conflict handling. A normal application startup must preserve edited plan settings.

## One request through the backend

1. The login handler validates email and password, verifies a salted scrypt password hash and signs a short-lived JWT containing the user ID as sub. Reject unknown users and bad passwords with the same 401 message.
2. Authentication middleware verifies signature, allowed algorithm, issuer, audience and expiry. It loads the current user from the database. Role and tenant scope come from this server-owned record.
3. Platform routes require super_admin. Tenant routes require a tenant account. On tenant routes, check the role allowed for that action and resolve the tenant's current plan and feature entitlement. Default to denied.
4. A tenant repository requires tenantId as an argument. A list filters by tenant_id, and an individual read, update or delete filters by tenant_id **and** project id in the SQL statement. An insert binds the authenticated tenant ID. Zero matching rows on an item operation produces 404.
5. Return selected fields and a stable error code. Log request ID, outcome and route without logging credentials, raw tokens or password hashes. Express error middleware maps validation, auth, missing row and constraint errors consistently.

Illustrative update, with bound parameters:

```sql
UPDATE projects
SET title = $1, updated_at = now()
WHERE tenant_id = $2 AND id = $3
RETURNING id, title, created_at, updated_at;
```

The plan change takes effect for authorization checks begun after the admin transaction commits. In the baseline an operation already authorized may complete during a concurrent toggle. If immediate revocation of in-flight writes becomes a requirement, coordinate the gate read and mutation inside a transaction with locks on the relevant entitlement and tenant assignment. Document the actual guarantee during implementation.

## Routes

All routes below use /api/v1 except infrastructure endpoints. Use JSON, a Bearer token for protected routes and strict request schemas. Use a consistent error body such as `{"error":{"code":"FEATURE_DISABLED","message":"Projects is disabled for this plan."}}`.

| Method and path | Caller | Input or result |
| --- | --- | --- |
| POST /auth/login | Public | email, password → 200 token and expiry. Rate-limit repeated attempts. |
| GET /me | Signed in | 200 identity, role and tenant/plan/enabled features where applicable. Never return password hashes. |
| GET /plans · POST /plans | Super Admin | List plans with feature flags or create a named plan. New plans default to all features disabled. Create returns 201. |
| PUT /plans/{id}/features/{key} | Super Admin | Body enabled boolean. Upsert the specified value. Repeat calls converge. Unknown plan/feature returns 404. |
| GET /tenants · POST /tenants · PATCH /tenants/{id}/plan | Super Admin | List tenants, atomically onboard a tenant with its first admin, or assign an existing planId. Return the saved tenant/assignment. |
| GET /projects · GET /projects/{id} | Tenant admin or user, Projects enabled | Tenant list or item. List supports bounded limit and offset with stable creation time and ID ordering. |
| POST /projects | Tenant admin, Projects enabled | title → 201 project. Server assigns tenant ownership. |
| PATCH /projects/{id} · DELETE /projects/{id} | Tenant admin, Projects enabled | Update title → 200. Delete → 204 with empty body. |
| GET /health · GET /docs · GET /openapi.json | Public | API health, interactive Swagger UI and the OpenAPI description. |

Use 400 for invalid input/unknown writable fields, 401 for an invalid session, 403 for role or entitlement denial, 404 for a missing or inaccessible resource after authorization and 409 for unique-name conflicts. Keep ROLE_FORBIDDEN distinct from FEATURE_DISABLED for UI states. Treat a well-formed nonexistent plan in an assignment as 404.

## Browser behavior

Login resolves the session through /me. Display tenant name and plan prominently. For Super Admin, render a plan selector, feature toggles and tenant assignment control. Show saving and failed-save states. For a tenant, render enabled modules and show read/write controls according to role. Keep the access token in memory for the demo. Refresh requires sign-in. On sign-out or switching, discard the token, session and project list, and cancel or ignore stale requests.

After a successful plan edit, refetch the affected view. In an already-open tenant tab, refetch /me on focus and on an explicit refresh action. On FEATURE_DISABLED, clear project data and refresh the session. A 401 returns the user to login. UI visibility must never grant API access.

## Design limits to discuss

- Global unique email and one tenant per tenant account keep login unambiguous. Multi-organization membership would introduce a memberships table, a selected tenant and a membership check on every switch.
- Shared tables make migrations and hosting simple. Application scoping requires discipline across every query. A future PostgreSQL row-level security policy could add an independent database boundary. Keep pool connection context transaction-local if adopting it.
- Reading current entitlements adds database work and makes committed toggles visible on the next check. Cache only after measuring, with a tenant/plan version or explicit invalidation across API instances.
- Keep v1 lists bounded. Offset pagination serves the demo. For large active tenants, switch to a cursor over (created_at, id) with the existing index. Measure actual query plans before adding indexes.

The second migration adds tasks, notes, milestones, bookmarks and activity. Members reads the existing tenant-scoped users table. See the [module permissions](../backend/README.md#workspace-modules), [migration](../backend/migrations/002_workspace.sql) and [complete endpoint contract](../backend/openapi.json).
