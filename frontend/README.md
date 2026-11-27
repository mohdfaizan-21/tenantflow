# Tenant Desk web console

A lightweight React and TypeScript interface for the Tenant Desk API. Platform admins manage subscription plans. Tenant admins manage their organization's projects. Tenant users can read projects, update shared tasks and post notes when their plan enables those modules.

## Local setup

Start the backend, migrate and seed its database. Use Node 22.12 or later. From this repository:

```sh
npm ci
npm run dev
```

Open http://localhost:5173. The default API origin is http://localhost:4000. To override it, copy `.env.example` to `.env`, set VITE_API_BASE_URL to the backend origin without /api/v1, and restart Vite. The backend's FRONTEND_ORIGIN must exactly match the browser origin. Passwords come from the backend seed configuration or the private submission email.

## Demo

1. Sign in as admin@atlas.example. Create a project, rename it and confirm deletion. Sign in as reader@atlas.example to see the same workspace with read-only project controls.
2. Choose **Switch account**, then sign in as the tenant assigned to Basic. On a fresh seed this is admin@birch.example. Only Tasks, Notes and Members appear as tabs. Open **Modules unavailable on Basic** to see the remaining plan restrictions.
3. In another browser session, sign in as platform@tenantdesk.example. Turn on Projects for Basic. Return to the Basic tenant and select **Refresh**. Open the newly available Projects tab to see that tenant's projects. Return Basic to the initial disabled setting after the demo.
4. Super Admin can compare feature switches under **Plans & access**. **New plan** creates a plan with all modules disabled. Under **Workspaces**, **New workspace** creates a tenant and its first Tenant Admin together. Choose a different plan to preview the changes, then select **Save plan**. **API documentation** opens the backend's interactive Swagger UI.

Users belong to tenants, tenants reference plans and projects reference their owning tenant. A plan-feature table supplies each subscription's enabled modules. The backend returns current permissions from /me and enforces them on all project operations. The frontend discards its in-memory token on a page reload or account switch and aborts requests when leaving a session. Use the in-app Refresh action to reload data while staying signed in.

Tenant Admin sees management actions within the enabled tabs. Tenant User gets the tabs and actions available to that role, with Activity reserved for Tenant Admin. Use the arrow keys to move focus between tabs and Enter or Space to open a tab.

Both admin roles open on **Dashboard**. Super Admin sees the subscription breakdown and the latest workspaces with recorded creation dates. Tenant Admin sees counts for enabled modules and recent workspace activity when the plan includes Activity.

## Production build

```sh
npm run build
npm run preview
```

For local preview, set FRONTEND_ORIGIN on the backend to the preview URL printed by Vite. On a static host such as Vercel, use `npm ci && npm run build`, publish `dist/`, and set VITE_API_BASE_URL to the hosted API origin **before** building. Set FRONTEND_ORIGIN on the API to the deployed frontend origin. VITE_ variables are visible to the browser. Keep database and signing credentials in the backend environment.

## Workspace modules

| Module | Basic | Team | Tenant user | Tenant admin |
| --- | --- | --- | --- | --- |
| Projects | Locked | Enabled | Read | Create, rename, delete |
| Tasks | Enabled | Enabled | Complete or reopen shared tasks | Also create and delete |
| Notes | Enabled | Enabled | Post, read and delete own notes | Also moderate workspace notes |
| Members | Enabled | Enabled | View workspace emails and roles | View workspace emails and roles |
| Milestones | Locked | Enabled | Read delivery dates | Add and remove milestones |
| Bookmarks | Locked | Enabled | Open saved links | Save and remove HTTP(S) links |
| Activity | Locked | Enabled | Restricted to admins | Read changes to enabled modules |

These are demo defaults. Super Admin can change each flag independently and assign plans. Super Admin uses the platform console. Tenant records remain scoped to the signed-in workspace.
