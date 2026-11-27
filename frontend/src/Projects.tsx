import { useState } from "react";
import { pageSize, type View, type Change } from "./view";
export function Projects({
  view,
  change,
  busy,
  go,
}: {
  view: View;
  change: Change;
  busy: boolean;
  go: (offset: number) => void;
}) {
  const [title, setTitle] = useState(""),
    [edit, setEdit] = useState(""),
    [draft, setDraft] = useState(""),
    [remove, setRemove] = useState("");
  const write = view.me.role === "tenant_admin";
  if (!view.me.features.includes("projects"))
    return (
      <section>
        <h2>Projects</h2>
        <p className="empty">
          Projects is disabled on the {view.me.planName} plan. A Super Admin can
          enable access in subscription settings.
        </p>
      </section>
    );
  return (
    <section>
      <div className="section-title">
        <h2>Projects</h2>
        <span className="count">{write ? "Manage projects" : "Read only"}</span>
      </div>
      {write && (
        <form
          className="inline"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await change("/projects", "POST", { title })) setTitle("");
          }}
        >
          <label>
            Project title
            <input
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy || !title.trim()}>
            Add project
          </button>
        </form>
      )}
      {!view.projects.length && (
        <p className="empty">No projects in this workspace yet.</p>
      )}
      {view.projects.map((p) => (
        <div className="row project" key={p.id}>
          {edit === p.id ? (
            <form
              className="inline"
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await change("/projects/" + p.id, "PATCH", { title: draft })
                )
                  setEdit("");
              }}
            >
              <label>
                New title
                <input
                  autoFocus
                  required
                  maxLength={120}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </label>
              <button className="quiet" disabled={busy || !draft.trim()}>
                Save
              </button>
              <button
                type="button"
                className="text"
                onClick={() => setEdit("")}
              >
                Cancel
              </button>
            </form>
          ) : (
            <>
              <div>
                <strong>{p.title}</strong>
                <small>
                  Updated{" "}
                  {new Date(p.updatedAt).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </small>
              </div>
              {write && (
                <div className="actions">
                  {remove === p.id ? (
                    <>
                      <button
                        className="danger"
                        disabled={busy}
                        onClick={async () => {
                          if (await change("/projects/" + p.id, "DELETE"))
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
                    <>
                      <button
                        className="text"
                        disabled={busy}
                        onClick={() => {
                          setEdit(p.id);
                          setDraft(p.title);
                          setRemove("");
                        }}
                      >
                        Rename
                      </button>
                      <button
                        className="text"
                        disabled={busy}
                        onClick={() => setRemove(p.id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      ))}
      {(view.offset > 0 || view.more) && (
        <nav>
          <button
            className="quiet"
            disabled={busy || view.offset === 0}
            onClick={() => go(Math.max(0, view.offset - pageSize))}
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
