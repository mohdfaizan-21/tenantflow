# Build and acceptance plan

The [design](DESIGN.md) picks a narrow product surface so the reviewer can see the architecture working. Estimates below are focused work time from the start of implementation. Reserve the final two hours before the stated deadline for delivery problems.

| Milestone | Budget | Exit condition |
| --- | --- | --- |
| M1 · Schema and fixtures | 2 h | Fresh PostgreSQL database migrates and seeds. A second seed leaves stable demo identities, plans and distinct project rows. |
| M2 · Login and query isolation | 3 h | Both tenant admins can log in, list their own projects and update their own rows. Integration checks prove the behavior at the real database boundary. |
| M3 · Roles and live entitlements | 3 h | Super Admin manages plans and assignments. One toggle changes API behavior with the same valid tenant token. The role/plan combinations below pass. |
| M4 · Browser and API docs | 3 h | Super Admin can manage toggles. Tenant screens show the active workspace, switch account and perform allowed operations. Swagger UI can authenticate and run the demonstrated routes. |
| M5 · Early hosted run | 2 h | Both repos are accessible. A hosted browser reaches the hosted API and persistent database. Open the frontend, health endpoint and docs from a fresh session. |
| M6 · Review and submit | 2 h | Re-run the acceptance checks, document actual setup, rehearse the demo, restore the seed scenario and fill the submission email. |

Start the first hosted health check as soon as M2 runs. If time tightens, drop visual polish and new modules. Keep the second plan, standard-user path, isolation checks, interactive docs and hosted verification.

## Acceptance checks

Use a disposable test database with Atlas on Team and Birch on Basic. For checks that require both tenants to have access, enable Projects for Basic in that fixture. Keep role, tenant and plan as independent test variables. Reset the fixture between tests.

| Brief requirement | Exercise | Expected evidence |
| --- | --- | --- |
| Strict query-level isolation | With both plans enabled, list as Atlas and Birch. As Birch admin, read, patch and delete a known Atlas project through the API. | Each list contains only its rows. All three foreign-ID requests return 404. Atlas reads its original row afterward. A missing UUID has the same 404 body. |
| Write ownership | Create a project as Atlas. Supply a tenantId on a second create request. | First row belongs to Atlas. Unexpected tenantId is rejected with 400 and creates no row. |
| JWT and role control | Test absent and expired tokens, then a valid standard user, a tenant admin and a Super Admin. | Invalid sessions get 401. A tenant user reads enabled projects and gets 403 on writes. A tenant admin gets 403 on platform routes. Super Admin can change plans. |
| Dynamic plan gates | Start on Atlas projects. Disable Team's Projects, refetch the tenant UI, and request the list using the original token. Re-enable it and repeat. | UI shows the disabled state. Direct API returns 403 while disabled and 200 after re-enable. Birch's entitlement is unchanged. |
| Plan assignment | Assign Atlas to Basic with Projects disabled. Fetch its session and project list. Restore Team. | Current plan and feature access change together. Existing rows remain available after restoration. |
| Schema, validation and errors | Run migration and seed twice appropriately; submit an empty title, malformed UUID, duplicate plan name and nonexistent plan assignment. | Re-running migrations is safe. Seed does not duplicate fixtures. Errors follow the documented shape. Failed changes leave prior state intact. |
| Frontend login and switching | Sign out of Atlas and log into Birch in the same tab. Repeat while a list request is pending. | Workspace label, plan and list match Birch. Late Atlas responses never populate the new session. |
| Deployment and delivery | Follow both READMEs from clean checkouts. Open all hosted links and run login, create and toggle through the deployed apps. | Record checked URL, commit and result privately. Both tenants and the Super Admin work with the credentials in the email. |

## What to capture for the reviewer

### Role tabs for the live review

Open **Plans & access** and **Workspaces** as Super Admin to show feature switches and subscriber assignments. Sign in as a Tenant Admin on Basic to show Tasks, Notes and Members, and expand the unavailable modules list. Enable Projects on Basic, then refresh that tenant session to reveal the Projects tab. Disable it again while that tab is open and refresh to show the fallback. Sign in as a Tenant User to demonstrate completing tasks and posting notes within that user's permissions. Activity is reserved for Tenant Admin. Use the Workspace subscriptions view to identify the current demo plans before recording.

Backend README should include prerequisites, exact install/migrate/seed/start/test commands, environment variable names, schema relationships, enforcement points, demo steps, API docs URL and known limitations. Frontend README should include its prerequisites, exact install/dev/build commands, API base URL setting, supported roles, schema overview in a paragraph and hosted frontend/API links. Verify each command as written. Document one concrete tradeoff from the final code. Keep credentials in the private reply.

## Hosting sequence

Proposed targets are Vercel for the frontend and Render for the Express API, with managed PostgreSQL. Use the production database URL and a separate JWT signing secret in the API environment. Supply unique demo passwords through seed configuration. The browser receives only the public API base URL. Apply migrations before starting code that needs them. Seed explicitly once, so a service restart preserves edits. Bind the API to the assigned port, allow the deployed frontend origin and test CORS from a real browser. Check a direct refresh of any client-side route and verify that a created project survives an API restart. Record the actual host settings in each repository.
