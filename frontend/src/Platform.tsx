import { useRef, useState, type FormEvent } from "react";
import { AdminLayout, initials } from "./AdminLayout";
import { PlatformDashboard } from "./Dashboards";
import type { Plan, Tenant } from "./api";
import type { View, Change } from "./view";
import { Tabs, TabPanel } from "./Tabs";

const pages = {
  dashboard: "Dashboard",
  plans: "Plans & access",
  workspaces: "Workspaces",
} as const;
const descriptions: Record<keyof typeof pages, string> = {
  dashboard: "Review subscriptions and the latest workspace additions.",
  plans: "Compare plans and control which modules each subscription includes.",
  workspaces:
    "Find a workspace and preview its access before changing its plan.",
};
type Page = keyof typeof pages;
type WorkspaceDraft = {
  name: string;
  slug: string;
  planId: string;
  adminEmail: string;
  adminPassword: string;
};
const emptyWorkspace: WorkspaceDraft = {
  name: "",
  slug: "",
  planId: "",
  adminEmail: "",
  adminPassword: "",
};

function enabled(plan: Plan) {
  return plan.features.filter((feature) => feature.enabled).length;
}

function WorkspaceRow({
  tenant,
  plans,
  busy,
  save,
}: {
  tenant: Tenant;
  plans: Plan[];
  busy: boolean;
  save: (plan: Plan) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState("");
  const current = plans.find((plan) => plan.id === tenant.planId);
  const proposed = plans.find((plan) => plan.id === draft);
  const changed = proposed && proposed.id !== tenant.planId;
  const gains = changed
    ? proposed.features.filter(
        (feature) =>
          feature.enabled &&
          !current?.features.some((f) => f.key === feature.key && f.enabled),
      )
    : [];
  const losses = changed
    ? (current?.features.filter(
        (feature) =>
          feature.enabled &&
          !proposed.features.some((f) => f.key === feature.key && f.enabled),
      ) ?? [])
    : [];

  return (
    <div className="td-workspace">
      <div className="td-workspace-identity">
        <span className="td-avatar" aria-hidden="true">
          {initials(tenant.name)}
        </span>
        <div>
          <strong>{tenant.name}</strong>
          <small>{tenant.slug}</small>
        </div>
      </div>
      <div className="td-current-plan">
        <small>Current plan</small>
        <strong>{current?.name ?? "Unavailable"}</strong>
      </div>
      <form
        className="td-assignment"
        onSubmit={async (event) => {
          event.preventDefault();
          if (changed && (await save(proposed))) setDraft("");
        }}
      >
        <label className="td-sr-only" htmlFor={"plan-" + tenant.id}>
          Plan for {tenant.name}
        </label>
        <select
          id={"plan-" + tenant.id}
          value={proposed?.id ?? tenant.planId}
          disabled={busy}
          onChange={(event) => setDraft(event.target.value)}
        >
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </select>
        <button className="td-button" disabled={busy || !changed}>
          Save plan
        </button>
      </form>
      {changed && (
        <p className="td-impact" aria-live="polite">
          {gains.length > 0 && (
            <span>
              <strong>Gains</strong>{" "}
              {gains.map((feature) => feature.label).join(", ")}
            </span>
          )}
          {losses.length > 0 && (
            <span>
              <strong>Loses</strong>{" "}
              {losses.map((feature) => feature.label).join(", ")}
            </span>
          )}
          {!gains.length && !losses.length && "Module access stays the same."}
        </p>
      )}
    </div>
  );
}

export function Platform({
  view,
  change,
  busy,
  loading,
  error,
  clearError,
  refresh,
  exit,
}: {
  view: View;
  change: Change;
  busy: boolean;
  loading: boolean;
  error: string;
  clearError: () => void;
  refresh: () => void;
  exit: () => void;
}) {
  const [page, setPage] = useState<Page>("dashboard");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [workspaceDialogOpen, setWorkspaceDialogOpen] = useState(false);
  const [workspace, setWorkspace] = useState<WorkspaceDraft>(emptyWorkspace);
  const dialog = useRef<HTMLDialogElement>(null);
  const workspaceDialog = useRef<HTMLDialogElement>(null);
  const createButton = useRef<HTMLButtonElement>(null);
  const workspaceButton = useRef<HTMLButtonElement>(null);
  const { plans, tenants, me } = view;
  const features = [
    ...new Map(
      plans
        .flatMap((plan) => plan.features)
        .map((feature) => [feature.key, feature]),
    ).values(),
  ];
  const visibleTenants = tenants.filter((tenant) =>
    (tenant.name + " " + tenant.slug)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const disabled = busy || loading;

  async function save(
    path: string,
    method: string,
    body: unknown,
    success: string,
  ) {
    setNotice("");
    const saved = await change(path, method, body);
    if (saved) setNotice(success);
    return saved;
  }

  async function createPlan(event: FormEvent) {
    event.preventDefault();
    const planName = name.trim();
    if (!planName || disabled) return;
    if (
      await save(
        "/plans",
        "POST",
        { name: planName },
        planName + " was created. All modules start disabled.",
      )
    ) {
      dialog.current?.close();
    }
  }

  async function createWorkspace(event: FormEvent) {
    event.preventDefault();
    const payload = {
      ...workspace,
      name: workspace.name.trim(),
      slug: workspace.slug.trim().toLowerCase(),
      adminEmail: workspace.adminEmail.trim().toLowerCase(),
    };
    if (!payload.name || !payload.slug || !payload.planId ||
        !payload.adminEmail || payload.adminPassword.length < 12 || disabled) return;
    if (await save("/tenants", "POST", payload, payload.name + " was created.")) {
      workspaceDialog.current?.close();
    }
  }

  function openPage(item: Page) {
    if (item === page) return;
    setPage(item);
    clearError();
    setNotice("");
  }

  return (
    <AdminLayout
      scope="Platform"
      role="Super Admin"
      email={me.email}
      page={pages[page]}
      title={page === "workspaces" ? "Workspace subscriptions" : pages[page]}
      description={descriptions[page]}
      busy={busy}
      loading={loading}
      refresh={() => {
        setNotice("");
        refresh();
      }}
      exit={exit}
      navigation={
        <Tabs
          id="platform"
          label="Super Admin sections"
          current={page}
          vertical
          select={openPage}
          items={(Object.keys(pages) as Page[]).map((item) => ({
            key: item,
            label: (
              <>
                <span
                  className={"td-nav-icon td-icon-" + item}
                  aria-hidden="true"
                />
                {pages[item]}
                {item !== "dashboard" && (
                  <span className="td-nav-count" aria-hidden="true">
                    {item === "plans" ? plans.length : tenants.length}
                  </span>
                )}
              </>
            ),
          }))}
        />
      }
      action={
        page === "plans" ? (
          <button
            ref={createButton}
            className="td-button td-new-plan"
            disabled={disabled}
            onClick={() => {
              setNotice("");
              clearError();
              setDialogOpen(true);
              dialog.current?.showModal();
            }}
          >
            <span aria-hidden="true">+</span> New plan
          </button>
        ) : page === "workspaces" ? (
          <button ref={workspaceButton} className="td-button td-new-plan"
            disabled={disabled || plans.length === 0} onClick={() => {
              setNotice("");
              clearError();
              setWorkspace({ ...emptyWorkspace, planId: plans[0]?.id ?? "" });
              setWorkspaceDialogOpen(true);
              workspaceDialog.current?.showModal();
            }}>
            <span aria-hidden="true">+</span> New workspace
          </button>
        ) : undefined
      }
    >
      <p className="td-save-status" role="status">
        {busy ? "Saving changes…" : notice}
      </p>
      {error && !dialogOpen && !workspaceDialogOpen && (
        <p className="td-error" role="alert">
          {error}
        </p>
      )}

      <TabPanel
        id="platform"
        tab="dashboard"
        active={page === "dashboard"}
        busy={loading || busy}
      >
        <PlatformDashboard
          plans={plans}
          tenants={tenants}
          featureCount={features.length}
          openWorkspaces={() => {
            openPage("workspaces");
            document.getElementById("platform-tab-workspaces")?.focus();
          }}
          openPlans={() => {
            openPage("plans");
            document.getElementById("platform-tab-plans")?.focus();
          }}
        />
      </TabPanel>

      <TabPanel
        id="platform"
        tab="plans"
        active={page === "plans"}
        busy={loading || busy}
      >
        <>
          <section className="td-panel" aria-labelledby="matrix-title">
            <div className="td-panel-head">
              <div>
                <h2 id="matrix-title">Module access</h2>
                <p>
                  Changing a switch updates access for every workspace on that
                  plan.
                </p>
              </div>
            </div>
            {plans.length ? (
              <div
                className="td-table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Plan comparison"
              >
                <table className="td-matrix">
                  <thead>
                    <tr>
                      <th scope="col">Module</th>
                      {plans.map((plan, index) => {
                        const count = tenants.filter(
                          (tenant) => tenant.planId === plan.id,
                        ).length;
                        return (
                          <th key={plan.id} scope="col">
                            <span
                              className={"td-plan-mark td-tone-" + (index % 3)}
                              aria-hidden="true"
                            >
                              {initials(plan.name)}
                            </span>
                            <strong>{plan.name}</strong>
                            <small>
                              {count} {count === 1 ? "workspace" : "workspaces"}{" "}
                              · {enabled(plan)} of {features.length} enabled
                            </small>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {features.map((feature) => (
                      <tr key={feature.key}>
                        <th scope="row">{feature.label}</th>
                        {plans.map((plan) => {
                          const setting = plan.features.find(
                            (item) => item.key === feature.key,
                          );
                          const isOn = setting?.enabled ?? false;
                          return (
                            <td key={plan.id}>
                              <button
                                className="td-switch"
                                role="switch"
                                aria-label={feature.label + " on " + plan.name}
                                aria-checked={isOn}
                                disabled={disabled || !setting}
                                onClick={() =>
                                  void save(
                                    "/plans/" +
                                      plan.id +
                                      "/features/" +
                                      feature.key,
                                    "PUT",
                                    { enabled: !isOn },
                                    feature.label +
                                      (isOn
                                        ? " disabled on "
                                        : " enabled on ") +
                                      plan.name +
                                      ".",
                                  )
                                }
                              >
                                <span
                                  className="td-switch-track"
                                  aria-hidden="true"
                                />
                                <span aria-hidden="true">
                                  {isOn ? "Enabled" : "Disabled"}
                                </span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="td-empty">
                Create a plan to configure module access.
              </p>
            )}
          </section>
        </>
      </TabPanel>
      <TabPanel
        id="platform"
        tab="workspaces"
        active={page === "workspaces"}
        busy={loading || busy}
      >
        <section className="td-panel" aria-labelledby="workspace-title">
          <div className="td-panel-head">
            <div>
              <h2 id="workspace-title">Workspaces</h2>
              <p>
                {visibleTenants.length} of {tenants.length} workspaces
              </p>
            </div>
            <label className="td-search">
              <span className="td-sr-only">Search workspaces</span>
              <input
                type="search"
                placeholder="Search workspaces"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>
          {visibleTenants.map((tenant) => (
            <WorkspaceRow
              key={tenant.id}
              tenant={tenant}
              plans={plans}
              busy={disabled}
              save={(plan) =>
                save(
                  "/tenants/" + tenant.id + "/plan",
                  "PATCH",
                  { planId: plan.id },
                  tenant.name + " moved to " + plan.name + ".",
                )
              }
            />
          ))}
          {visibleTenants.length === 0 && (
            <p className="td-empty">
              {query.trim()
                ? "No workspaces match your search."
                : "No workspaces available."}
            </p>
          )}
        </section>
      </TabPanel>

      <dialog
        className="td-dialog"
        ref={dialog}
        aria-labelledby="create-plan-title"
        onClose={() => {
          setDialogOpen(false);
          setName("");
          clearError();
          createButton.current?.focus();
        }}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <form onSubmit={createPlan}>
          <h2 id="create-plan-title">Create a plan</h2>
          <p>
            New plans start with all modules disabled. Configure access after
            creating the plan.
          </p>
          <label>
            Plan name
            <input
              value={name}
              maxLength={60}
              required
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
          </label>
          {error && (
            <p className="td-error" role="alert">
              {error}
            </p>
          )}
          <div className="td-dialog-actions">
            <button
              type="button"
              className="td-button td-secondary"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button className="td-button" disabled={disabled || !name.trim()}>
              {busy ? "Creating…" : "Create plan"}
            </button>
          </div>
        </form>
      </dialog>
      <dialog className="td-dialog td-workspace-dialog" ref={workspaceDialog}
        aria-labelledby="create-workspace-title" onClose={() => {
          setWorkspaceDialogOpen(false);
          setWorkspace(emptyWorkspace);
          clearError();
          workspaceButton.current?.focus();
        }} onCancel={(event) => { if (busy) event.preventDefault(); }}>
        <form onSubmit={createWorkspace}>
          <h2 id="create-workspace-title">Create a workspace</h2>
          <p>Create the tenant and its first Tenant Admin in one transaction.</p>
          <div className="td-form-grid">
            <label>Workspace name<input autoFocus required minLength={2} maxLength={100}
              value={workspace.name} onChange={(event) => setWorkspace({ ...workspace, name: event.target.value })} /></label>
            <label>Workspace slug<input required minLength={2} maxLength={60}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="north-star"
              value={workspace.slug} onChange={(event) => setWorkspace({ ...workspace, slug: event.target.value.toLowerCase() })} /></label>
            <label>Subscription plan<select required value={workspace.planId}
              onChange={(event) => setWorkspace({ ...workspace, planId: event.target.value })}>
              {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
            </select></label>
            <label>Tenant Admin email<input type="email" required maxLength={254}
              value={workspace.adminEmail} onChange={(event) => setWorkspace({ ...workspace, adminEmail: event.target.value })} /></label>
            <label className="td-form-wide">Temporary password<input type="password" required minLength={12} maxLength={256}
              autoComplete="new-password" value={workspace.adminPassword}
              onChange={(event) => setWorkspace({ ...workspace, adminPassword: event.target.value })} />
              <small>Use at least 12 characters. Share it privately with the workspace admin.</small>
            </label>
          </div>
          {error && <p className="td-error" role="alert">{error}</p>}
          <div className="td-dialog-actions">
            <button type="button" className="td-button td-secondary" disabled={busy}
              onClick={() => workspaceDialog.current?.close()}>Cancel</button>
            <button className="td-button" disabled={disabled || workspace.adminPassword.length < 12}>
              {busy ? "Creating…" : "Create workspace"}
            </button>
          </div>
        </form>
      </dialog>
    </AdminLayout>
  );
}
