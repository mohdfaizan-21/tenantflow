# Assessment requirements audit

Audit date: 27 November 2026. This maps the employer brief to observable implementation and tests. Product enhancements are listed separately from required behavior.

## Brief-to-software traceability

| Brief requirement | Implementation evidence | Verification | Status |
| --- | --- | --- | --- |
| Multi-tenant SaaS with strict query-level isolation | Every tenant resource query binds the authenticated `tenantId`; item reads, updates and deletes filter by tenant and resource ID. A foreign resource is indistinguishable from a missing one. | Real PostgreSQL tests attempt foreign list, read, update and delete operations across five workspaces and receive empty results or 404. | Complete |
| Super Admin plan management | Platform routes list/create plans, independently toggle all seven plan features and reassign a workspace's plan. | Integration tests change a flag and plan assignment using an existing tenant token and observe access change immediately. | Complete |
| Per-feature backend and frontend control | The API rejects disabled modules with `FEATURE_DISABLED`; the UI derives its tabs from `/me` and shows unavailable modules. | Seven-feature gate tests check Basic and Team. Browser tests confirm different role-appropriate tabs. | Complete |
| Normalized and indexed database | `plans`, `features`, `plan_features`, `tenants`, `users` and tenant-owned resource tables use keys, constraints and tenant-first indexes. | Migrations and seed run twice in a random PostgreSQL schema without duplication. | Complete |
| JWT authentication and RBAC | Thirty-minute HS256 tokens are verified for algorithm, issuer, audience and expiry. Server-loaded roles are Super Admin, Tenant Admin and Tenant User. | Tests cover missing, expired and valid tokens plus all role boundaries. | Complete |
| Validation and centralized errors | Strict Zod schemas reject unknown fields; database constraints are translated into the documented JSON error envelope. | Tests cover malformed IDs, blank input, unsafe URLs, impossible dates, duplicates and missing assignments. | Complete |
| REST API and documentation | Versioned JSON routes use appropriate HTTP methods and response codes. OpenAPI JSON and Swagger UI are public. | Integration tests open health, Swagger and the OpenAPI contract, including workspace onboarding. | Complete |
| Lightweight demonstration frontend | React/Vite supports login/switching, Dashboard-first admin layouts, plan toggles, workspace subscriptions and tenant module actions. | Production build passes. Chrome verifies both admin roles, Tenant User restrictions, onboarding and 390px layout. | Complete |
| Tenant login/switching and scoped operations | Seeded identities demonstrate three roles and two tenants. A workspace can be created with its first Tenant Admin in one transaction. | Browser test creates a workspace and signs in as its admin. Failed onboarding is proven to roll back. | Complete |
| Repositories, hosted links, API docs link and test credentials | Both local repositories and private credential/submission documents exist. | GitHub publication and live frontend/backend verification require the candidate's hosting accounts. | Delivery pending |

## Five-workspace flow exercised

The integration suite starts with Atlas Studio and Birch Labs, then onboards Cedar Health, Delta Works and Ember Studio through the public API. For each workspace it:

1. Signs in as that workspace's Tenant Admin.
2. Creates and renames a project.
3. Creates and completes a task.
4. Publishes a note.
5. Creates a milestone and an HTTP(S) bookmark.
6. Reads the member directory, dashboard report and activity feed.
7. Uses the next workspace's token to attempt foreign reads and deletes.
8. Confirms no foreign item appears and all foreign item actions return 404.
9. Deletes each workspace's own test records and restores the original plan flags.

This uses a randomly named real PostgreSQL schema and real HTTP server. The schema is dropped after the run, so it does not contaminate local demo data.

## Enhancements beyond the minimum brief

- Seven independently gated modules: Projects, Tasks, Notes, Members, Milestones, Bookmarks and Activity.
- Role-specific Dashboard-first navigation for both admin roles.
- Tenant-scoped reports and audit activity filtered by enabled modules.
- Atomic workspace plus first-admin onboarding with rollback on conflict.
- Accessible tabs, labeled dialogs, keyboard behavior, focus return, responsive tables and mobile layouts.

## Remaining release work

There is no known local implementation gap against the brief. The remaining gap is external delivery: publish both repositories, deploy the API/database and frontend, run migrations and seed on the hosted database, verify all public links from a fresh browser, and place the final URLs and credentials in the reply email.
