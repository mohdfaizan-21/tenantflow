import type { Identity } from "./api";

export const modules = [
  { key: "projects", label: "Projects" },
  { key: "tasks", label: "Tasks" },
  { key: "notes", label: "Notes" },
  { key: "members", label: "Members" },
  { key: "milestones", label: "Milestones" },
  { key: "bookmarks", label: "Bookmarks" },
  { key: "activity", label: "Activity" },
] as const;
export type ModuleKey = (typeof modules)[number]["key"];
export function workspaceModules({ role, features }: Identity) {
  const visible = modules.filter(
    ({ key }) => role === "tenant_admin" || key !== "activity",
  );
  return {
    available: visible.filter(({ key }) => features.includes(key)),
    locked: visible.filter(({ key }) => !features.includes(key)),
  };
}
export type ExtraModule = Exclude<ModuleKey, "projects">;
export type ModuleRow = {
  id: string;
  title: string;
  detail?: string;
  url?: string;
  done?: boolean;
  authorId?: string;
};
type Get = <T>(path: string) => Promise<T>;
export async function moduleRows(
  key: ExtraModule,
  path: string,
  get: Get,
): Promise<ModuleRow[]> {
  switch (key) {
    case "tasks":
      return get<{ id: string; title: string; done: boolean }[]>(path);
    case "notes":
      return (
        await get<
          {
            id: string;
            body: string;
            author: string;
            authorId: string;
            createdAt: string;
          }[]
        >(path)
      ).map((n) => ({
        id: n.id,
        title: n.body,
        detail: n.author + " · " + new Date(n.createdAt).toLocaleDateString(),
        authorId: n.authorId,
      }));
    case "members":
      return (
        await get<{ id: string; email: string; role: string }[]>(path)
      ).map((m) => ({
        id: m.id,
        title: m.email,
        detail: m.role === "tenant_admin" ? "Tenant admin" : "Tenant user",
      }));
    case "milestones":
      return (
        await get<{ id: string; title: string; dueDate: string }[]>(path)
      ).map((m) => ({ ...m, detail: "Due " + m.dueDate }));
    case "bookmarks":
      return (
        await get<{ id: string; title: string; url: string }[]>(path)
      ).map((b) => ({ ...b, detail: new URL(b.url).hostname }));
    case "activity":
      return (
        await get<
          { id: string; module: string; action: string; createdAt: string }[]
        >(path)
      ).map((a) => ({
        id: a.id,
        title:
          ({
            projects: "Project",
            tasks: "Task",
            notes: "Note",
            milestones: "Milestone",
            bookmarks: "Bookmark",
          }[a.module] ?? a.module) +
          " " +
          a.action,
        detail: new Date(a.createdAt).toLocaleString(),
      }));
  }
}
