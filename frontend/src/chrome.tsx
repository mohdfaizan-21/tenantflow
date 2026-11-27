import { apiOrigin } from "./api";
export function Brand() {
  return (
    <div className="brand">
      <span className="mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Tenant Desk
    </div>
  );
}
export function DocsLink() {
  return (
    <a
      className="docs"
      href={apiOrigin + "/docs/"}
      target="_blank"
      rel="noreferrer"
    >
      API documentation ↗
    </a>
  );
}
