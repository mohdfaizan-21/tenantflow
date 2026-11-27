import { Brand, DocsLink } from "./chrome";
import { AdminLayout } from "./AdminLayout";
import { TenantDashboard } from "./Dashboards";
import { workspaceModules } from "./modules";
import type { ModuleKey } from "./modules";
import { Projects } from "./Projects";
import { ModulePanel } from "./ModulePanel";
import { Tabs, TabPanel } from "./Tabs";
import type { Change, View } from "./view";
import "./tenant.css";

export type WorkspaceTab = "dashboard" | ModuleKey;

export function TenantWorkspace({
  view,
  error,
  loading,
  busy,
  pendingModule,
  change,
  select,
  go,
  refresh,
  exit,
}: {
  view: View | null;
  error: string;
  loading: boolean;
  busy: boolean;
  pendingModule: WorkspaceTab | null;
  change: Change;
  select: (key: WorkspaceTab) => void;
  go: (offset: number) => void;
  refresh: () => void;
  exit: () => void;
}) {
  const { available, locked } = view
    ? workspaceModules(view.me)
    : { available: [], locked: [] };
  const current = pendingModule ?? (view?.report ? "dashboard" : view?.module);
  const modulePanels = view && (
    <>
      {available.map(({ key, label }) => (
        <TabPanel
          key={key}
          id="workspace"
          tab={key}
          active={key === current}
          busy={loading || busy}
        >
          {pendingModule ? (
            <p className="tenant-loading" role="status">
              Loading {label.toLowerCase()}…
            </p>
          ) : key === "projects" ? (
            <Projects
              view={view}
              change={change}
              busy={busy || loading}
              go={go}
            />
          ) : (
            <ModulePanel
              module={key}
              view={view}
              change={change}
              busy={busy || loading}
              go={go}
            />
          )}
        </TabPanel>
      ))}
    </>
  );
  const lockedModules = view && (
    <>
      {locked.length > 0 && (
        <details className="tenant-locked">
          <summary>
            Modules unavailable on {view.me.planName} ({locked.length})
          </summary>
          <ul>
            {locked.map(({ key, label }) => (
              <li key={key}>{label}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );

  if (view?.me.role === "tenant_admin") {
    const activeTab = current ?? "dashboard";
    const items = [
      { key: "dashboard" as const, label: "Dashboard" },
      ...available,
    ];
    const label =
      items.find(({ key }) => key === activeTab)?.label ?? "Dashboard";
    return (
      <AdminLayout
        scope={view.me.tenantName ?? "Workspace"}
        role="Tenant Admin"
        email={view.me.email}
        page={label}
        title={
          activeTab === "dashboard"
            ? (view.me.tenantName ?? "Workspace")
            : label
        }
        description={
          activeTab === "dashboard"
            ? view.me.planName + " plan · Workspace report"
            : view.me.planName + " plan"
        }
        navigation={
          <Tabs
            id="workspace"
            label="Tenant Admin sections"
            current={activeTab}
            vertical
            select={select}
            disabled={busy}
            items={items.map(({ key, label }) => ({
              key,
              label: (
                <>
                  <span
                    className={
                      key === "dashboard"
                        ? "td-nav-icon td-icon-dashboard"
                        : "td-nav-icon td-icon-module"
                    }
                    aria-hidden="true"
                  />
                  {label}
                </>
              ),
            }))}
          />
        }
        refresh={refresh}
        exit={exit}
        busy={busy}
        loading={loading}
      >
        {error && (
          <p className="td-error tenant-admin-error" role="alert">
            {error}
          </p>
        )}
        <TabPanel
          id="workspace"
          tab="dashboard"
          active={activeTab === "dashboard"}
          busy={loading || busy}
        >
          {view.report ? (
            <TenantDashboard report={view.report} planName={view.me.planName} />
          ) : (
            <p className="tenant-loading" role="status">
              Loading workspace report…
            </p>
          )}
        </TabPanel>
        {activeTab !== "dashboard" ? (
          <div className="tenant-panels">{modulePanels}</div>
        ) : (
          modulePanels
        )}
        {lockedModules}
      </AdminLayout>
    );
  }
  return (
    <div className="tenant-console">
      <header className="tenant-header">
        <Brand />
        <div className="header-actions">
          <DocsLink />
          <button className="quiet" onClick={exit}>
            Switch account
          </button>
        </div>
      </header>
      <main className="tenant-main">
        <div className="tenant-intro">
          <div>
            <h1>{view?.me.tenantName ?? "Workspace"}</h1>
            {view && (
              <p className="tenant-identity">
                <strong>{view.me.planName} plan</strong>
                <span>Tenant User</span>
                <span>{view.me.email}</span>
              </p>
            )}
          </div>
          <button
            className="quiet"
            onClick={refresh}
            disabled={busy || loading}
          >
            <span aria-hidden="true">↻ </span>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
        {view && (
          <>
            {current && available.length > 0 ? (
              <div className="tenant-panels">
                <div className="tenant-module-tabs">
                  <Tabs
                    id="workspace"
                    label="Workspace modules"
                    items={available}
                    current={current}
                    select={select}
                    disabled={busy}
                  />
                </div>
                {modulePanels}
              </div>
            ) : (
              <section className="tenant-no-access">
                <h2>No modules available</h2>
                <p>Ask your Super Admin to review access for this plan.</p>
              </section>
            )}
            {lockedModules}
          </>
        )}
        {!view && loading && (
          <p className="tenant-loading" role="status">
            Loading workspace…
          </p>
        )}
      </main>
    </div>
  );
}
