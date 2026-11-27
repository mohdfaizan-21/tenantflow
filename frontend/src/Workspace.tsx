import { useCallback, useEffect, useRef, useState } from "react";
import {
  request,
  ApiError,
  message,
  type Identity,
  type Project,
  type Tenant,
  type Plan,
  type WorkspaceReport,
} from "./api";
import { Platform } from "./Platform";
import { moduleRows, workspaceModules } from "./modules";
import { TenantWorkspace, type WorkspaceTab } from "./TenantWorkspace";
import { pageSize, type View } from "./view";
export function Console({
  token,
  onExit,
}: {
  token: string;
  onExit: (msg?: string) => void;
}) {
  const [view, setView] = useState<View | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [pendingModule, setPendingModule] = useState<WorkspaceTab | null>(null);
  const selected = useRef<WorkspaceTab | null>(null);
  const active = useRef(true),
    pending = useRef<AbortController | null>(null),
    mutation = useRef<AbortController | null>(null),
    page = useRef(0);
  const reload = useCallback(
    async (offset = page.current) => {
      pending.current?.abort();
      const controller = new AbortController();
      pending.current = controller;
      const get = <T,>(path: string) =>
        request<T>(path, token, "GET", undefined, controller.signal);
      setLoading(true);
      setError("");
      try {
        const me = await get<Identity>("/me");
        const data: View = {
          me,
          module: null,
          rows: [],
          projects: [],
          plans: [],
          tenants: [],
          report: null,
          offset,
          more: false,
        };
        if (me.role === "super_admin")
          [data.plans, data.tenants] = await Promise.all([
            get<Plan[]>("/plans"),
            get<Tenant[]>("/tenants"),
          ]);
        else {
          const { available } = workspaceModules(me);
          const dashboard =
            me.role === "tenant_admin" &&
            (selected.current === null ||
              selected.current === "dashboard" ||
              !available.some((m) => m.key === selected.current));
          if (dashboard)
            data.report = await get<WorkspaceReport>("/workspace-report");
          else
            data.module =
              available.find((m) => m.key === selected.current)?.key ??
              available[0]?.key ??
              null;
          if (data.module) {
            const start = data.module === selected.current ? offset : 0;
            data.offset = start;
            const path =
              "/" +
              data.module +
              "?limit=" +
              (pageSize + 1) +
              "&offset=" +
              start;
            if (data.module === "projects") {
              const rows = await get<Project[]>(path);
              data.projects = rows.slice(0, pageSize);
              data.more = rows.length > pageSize;
            } else {
              const rows = await moduleRows(data.module, path, get);
              data.rows = rows.slice(0, pageSize);
              data.more = rows.length > pageSize;
            }
            if (
              !data.rows.length &&
              !data.projects.length &&
              start > 0 &&
              !controller.signal.aborted
            ) {
              await reload(0);
              return;
            }
          }
        }
        if (!controller.signal.aborted) {
          selected.current = data.report ? "dashboard" : data.module;
          page.current = data.offset;
          setView(data);
        }
      } catch (e) {
        if (controller.signal.aborted) return;
        setView(null);
        if (e instanceof ApiError && e.status === 401)
          onExit("Your session expired. Please sign in.");
        else if (e instanceof ApiError && e.code === "FEATURE_DISABLED") {
          // A plan change can commit between /me and the list query.
          setError(
            "Workspace access changed. Refresh to load the current plan.",
          );
        } else setError(message(e));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setPendingModule(null);
        }
      }
    },
    [token, onExit],
  );
  useEffect(() => {
    active.current = true;
    void reload();
    const focus = () => {
      if (!mutation.current) void reload();
    };
    window.addEventListener("focus", focus);
    return () => {
      active.current = false;
      pending.current?.abort();
      mutation.current?.abort();
      window.removeEventListener("focus", focus);
    };
  }, [reload]);
  async function change(path: string, method: string, body?: unknown) {
    if (mutation.current) return false;
    const controller = new AbortController();
    mutation.current = controller;
    pending.current?.abort();
    setBusy(true);
    setError("");
    try {
      await request(path, token, method, body, controller.signal);
      if (active.current) await reload(method === "POST" ? 0 : page.current);
      return !controller.signal.aborted;
    } catch (e) {
      if (controller.signal.aborted) return false;
      if (e instanceof ApiError && e.status === 401)
        onExit("Your session expired. Please sign in.");
      else if (e instanceof ApiError && e.status === 403) {
        setView(null);
        await reload();
      } else {
        setError(message(e));
      }
      return false;
    } finally {
      if (active.current) {
        setBusy(false);
        setLoading(false);
      }
      mutation.current = null;
    }
  }
  if (view?.me.role === "super_admin") {
    return (
      <Platform
        view={view}
        change={change}
        busy={busy}
        loading={loading}
        error={error}
        clearError={() => setError("")}
        refresh={() => void reload()}
        exit={() => onExit()}
      />
    );
  }
  return (
    <TenantWorkspace
      view={view}
      error={error}
      loading={loading}
      busy={busy}
      pendingModule={pendingModule}
      change={change}
      select={(key) => {
        if (key === selected.current) return;
        selected.current = key;
        setPendingModule(key);
        void reload(0);
      }}
      go={(offset) => void reload(offset)}
      refresh={() => void reload()}
      exit={() => onExit()}
    />
  );
}
