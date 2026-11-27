import { useState, type FormEvent } from "react";
import { modules, type ExtraModule } from "./modules";
import type { View, Change } from "./view";
import { pageSize } from "./view";
const description: Record<ExtraModule, string> = {
  tasks: "Track shared work and mark tasks complete.",
  notes: "Post updates for people in this workspace.",
  members: "People and roles in this workspace.",
  milestones: "Upcoming delivery dates, earliest first.",
  bookmarks: "Shared links for this workspace.",
  activity: "Recent changes to enabled workspace modules.",
};
export function ModulePanel({
  module,
  view,
  change,
  busy,
  go,
}: {
  module: ExtraModule;
  view: View;
  change: Change;
  busy: boolean;
  go: (offset: number) => void;
}) {
  const [title, setTitle] = useState(""),
    [extra, setExtra] = useState(""),
    [remove, setRemove] = useState("");
  const admin = view.me.role === "tenant_admin";
  const canCreate =
    module === "notes" ||
    (admin && ["tasks", "milestones", "bookmarks"].includes(module));
  async function create(event: FormEvent) {
    event.preventDefault();
    const body =
      module === "notes"
        ? { body: title }
        : module === "milestones"
          ? { title, dueDate: extra }
          : module === "bookmarks"
            ? { title, url: extra }
            : { title };
    if (await change("/" + module, "POST", body)) {
      setTitle("");
      setExtra("");
    }
  }
  return (
    <section aria-label={module}>
      <h2>{modules.find((m) => m.key === module)?.label}</h2>
      <p className="module-description">{description[module]}</p>
      {canCreate && (
        <form className="inline module-form" onSubmit={create}>
          <label>
            {module === "notes"
              ? "Update"
              : module === "tasks"
                ? "Task"
                : module === "milestones"
                  ? "Milestone"
                  : "Link title"}
            {module === "notes" ? (
              <textarea
                rows={2}
                required
                maxLength={1000}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            ) : (
              <input
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
          </label>
          {module === "milestones" && (
            <label>
              Due date
              <input
                type="date"
                required
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
              />
            </label>
          )}
          {module === "bookmarks" && (
            <label>
              Web address
              <input
                type="url"
                required
                value={extra}
                placeholder="https://"
                onChange={(e) => setExtra(e.target.value)}
              />
            </label>
          )}
          <button className="primary" disabled={busy || !title.trim()}>
            {module === "notes"
              ? "Post note"
              : module === "tasks"
                ? "Add task"
                : module === "bookmarks"
                  ? "Save bookmark"
                  : "Add milestone"}
          </button>
        </form>
      )}
      {!view.rows.length && (
        <p className="empty">
          {module === "activity"
            ? "Changes will appear here as your team works."
            : "No " + module + " in this workspace yet."}
        </p>
      )}
      {view.rows.map((row) => (
        <div className="row module-row" key={row.id}>
          <div>
            {row.url ? (
              <a href={row.url} target="_blank" rel="noopener noreferrer">
                {row.title} ↗
              </a>
            ) : (
              <strong>{row.title}</strong>
            )}
            {row.detail && <small>{row.detail}</small>}
            {module === "tasks" && (
              <small>{row.done ? "Completed" : "Open"}</small>
            )}
          </div>
          <div className="actions">
            {module === "tasks" && (
              <button
                className="quiet"
                disabled={busy}
                onClick={() =>
                  void change("/tasks/" + row.id, "PATCH", { done: !row.done })
                }
              >
                {row.done ? "Reopen" : "Complete"}
              </button>
            )}
            {((admin &&
              ["notes", "tasks", "milestones", "bookmarks"].includes(module)) ||
              (module === "notes" && row.authorId === view.me.id)) &&
              (remove === row.id ? (
                <>
                  <button
                    className="danger"
                    disabled={busy}
                    onClick={async () => {
                      if (await change("/" + module + "/" + row.id, "DELETE"))
                        setRemove("");
                    }}
                  >
                    Confirm delete
                  </button>
                  <button className="text" onClick={() => setRemove("")}>
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  className="text"
                  disabled={busy}
                  onClick={() => setRemove(row.id)}
                >
                  Delete
                </button>
              ))}
          </div>
        </div>
      ))}
      {(view.more || view.offset > 0) && (
        <nav aria-label="Pagination">
          <button
            className="quiet"
            disabled={busy || !view.offset}
            onClick={() => go(view.offset - pageSize)}
          >
            Previous
          </button>
          <span>Page {view.offset / pageSize + 1}</span>
          <button
            className="quiet"
            disabled={busy || !view.more}
            onClick={() => go(view.offset + pageSize)}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
