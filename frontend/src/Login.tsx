import { useState, type FormEvent } from "react";
import { request, message } from "./api";
import { Brand, DocsLink } from "./chrome";
export function Login({
  onLogin,
  notice,
}: {
  onLogin: (token: string) => void;
  notice: string;
}) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await request<{ token: string }>(
        "/auth/login",
        undefined,
        "POST",
        { email: email.trim(), password },
      );
      onLogin(data.token);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login">
      <aside className="login-aside">
        <Brand />
        <div className="cover">
          <div className="cover-art" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <h1>
            Workspace <br />
            console
          </h1>
          <p>Manage projects, workspaces and subscription access.</p>
        </div>
        <DocsLink />
      </aside>
      <main className="login-main">
        <form className="login-form" onSubmit={submit}>
          <h2>Sign in</h2>
          <p className="sub">Use the account issued for your workspace.</p>
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {(error || notice) && (
            <p className="alert" role="alert">
              {error || notice}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span>
          </button>
        </form>
      </main>
    </div>
  );
}
