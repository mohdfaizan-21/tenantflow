import type { ReactNode } from "react";
import { initials } from "./AdminLayout";
import type { Plan, Tenant, WorkspaceReport } from "./api";
import { modules } from "./modules";
import "./dashboard.css";

type Metric = { label: string; value: number; detail?: string };

function Metrics({ items }: { items: Metric[] }) {
  return (
    <dl className="td-metrics">
      {items.map(({ label, value, detail }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value.toLocaleString()}</dd>
          {detail && <dd className="td-metric-detail">{detail}</dd>}
        </div>
      ))}
    </dl>
  );
}

function ReportPanel({
  id,
  title,
  description,
  action,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="td-panel td-report-panel" aria-labelledby={id}>
      <div className="td-panel-head">
        <div>
          <h2 id={id}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function PlatformDashboard({
  plans,
  tenants,
  featureCount,
  openWorkspaces,
  openPlans,
}: {
  plans: Plan[];
  tenants: Tenant[];
  featureCount: number;
  openWorkspaces: () => void;
  openPlans: () => void;
}) {
  const planData = plans.map((plan) => ({
    ...plan,
    count: tenants.filter((tenant) => tenant.planId === plan.id).length,
  }));
  const dated = tenants.flatMap((tenant) =>
    tenant.createdAt ? [{ ...tenant, createdAt: tenant.createdAt }] : [],
  );
  const recent = dated
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 5);
  const undated = tenants.filter((tenant) => !tenant.createdAt);
  return (
    <div className="td-dashboard">
      <Metrics
        items={[
          { label: "Workspaces", value: tenants.length },
          { label: "Subscription plans", value: plans.length },
          { label: "Configurable modules", value: featureCount },
        ]}
      />
      <div className="td-report-grid">
        <ReportPanel
          id="subscription-report"
          title="Subscription breakdown"
          description="Workspace assignments by plan"
          action={
            <button className="td-button td-secondary" onClick={openPlans}>
              Manage plans
            </button>
          }
        >
          <ul className="td-report-list">
            {planData.map((plan) => (
              <li className="td-report-item td-distribution" key={plan.id}>
                <div>
                  <strong>{plan.name}</strong>
                  <span>
                    {plan.count} {plan.count === 1 ? "workspace" : "workspaces"}
                  </span>
                </div>
                <div className="td-report-track" aria-hidden="true">
                  <span
                    style={{
                      width:
                        (tenants.length
                          ? (plan.count / tenants.length) * 100
                          : 0) + "%",
                    }}
                  />
                </div>
                <small>
                  {plan.features.filter((feature) => feature.enabled).length}{" "}
                  modules enabled
                </small>
              </li>
            ))}
          </ul>
          {!plans.length && (
            <p className="td-empty">
              Plan assignments will appear here once you create a plan.
            </p>
          )}
        </ReportPanel>
        <ReportPanel
          id="recent-workspaces"
          title="Recently added workspaces"
          action={
            <button className="td-button td-secondary" onClick={openWorkspaces}>
              View workspaces
            </button>
          }
        >
          {recent.length ? (
            <ul className="td-report-list">
              {recent.map((tenant) => (
                <li className="td-report-item td-event" key={tenant.id}>
                  <span className="td-avatar" aria-hidden="true">
                    {initials(tenant.name)}
                  </span>
                  <div>
                    <strong>{tenant.name}</strong>
                    <small>
                      {plans.find((plan) => plan.id === tenant.planId)?.name ??
                        "Plan unavailable"}
                    </small>
                  </div>
                  <time dateTime={tenant.createdAt}>
                    {date.format(new Date(tenant.createdAt))}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="td-empty">
              {tenants.length
                ? "Recent entries will appear as new workspaces are added."
                : "No workspaces have been added yet."}
            </p>
          )}
          {undated.length > 0 && (
            <div className="td-report-foot">
              <strong>Creation date unavailable</strong>
              <p>
                {undated
                  .slice(0, 3)
                  .map((tenant) => tenant.name)
                  .join(", ")}
                {undated.length > 3
                  ? " and " + (undated.length - 3) + " more"
                  : ""}
              </p>
            </div>
          )}
        </ReportPanel>
      </div>
    </div>
  );
}

export function TenantDashboard({
  report,
  planName,
}: {
  report: WorkspaceReport;
  planName: string | null;
}) {
  const metrics = modules.flatMap<Metric>(({ key, label }) => {
    if (key === "activity") return [];
    if (key === "tasks")
      return report.tasks
        ? [
            {
              label,
              value: report.tasks.total,
              detail: report.tasks.completed + " completed",
            },
          ]
        : [];
    const total = report.totals[key];
    return total === undefined ? [] : [{ label, value: total }];
  });
  return (
    <div className="td-dashboard">
      {metrics.length > 0 && <Metrics items={metrics} />}
      {report.activity !== null && (
        <ReportPanel id="recent-activity" title="Recent workspace activity">
          {report.activity.length ? (
            <ul className="td-report-list">
              {report.activity.map((event) => (
                <li className="td-report-item td-event" key={event.id}>
                  <div>
                    <strong>
                      {modules.find(({ key }) => key === event.module)?.label ??
                        event.module}
                    </strong>
                    <small>Record {event.action}</small>
                  </div>
                  <time dateTime={event.createdAt}>
                    {date.format(new Date(event.createdAt))}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="td-empty">Workspace changes will appear here.</p>
          )}
        </ReportPanel>
      )}
      {metrics.length === 0 && report.activity === null && (
        <section className="td-panel">
          <p className="td-empty">
            Workspace reports appear when modules are enabled on{" "}
            {planName ?? "your plan"}.
          </p>
        </section>
      )}
    </div>
  );
}
