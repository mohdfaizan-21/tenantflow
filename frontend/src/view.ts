import type { Identity, Project, Tenant, Plan, WorkspaceReport } from "./api";
import type { ModuleKey, ModuleRow } from "./modules";
export type View = {
  module: ModuleKey | null;
  rows: ModuleRow[];
  me: Identity;
  projects: Project[];
  plans: Plan[];
  tenants: Tenant[];
  report: WorkspaceReport | null;
  more: boolean;
  offset: number;
};
export const pageSize = 10;
export type Change = (
  path: string,
  method: string,
  body?: unknown,
) => Promise<boolean>;
