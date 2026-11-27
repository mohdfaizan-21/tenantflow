# Working rules

- On resume, read CONTEXT.md. Open only the section of docs/BUILD.md or docs/DESIGN.md needed for the active milestone. Read private/INTERVIEW.md only for interview work or a changed design.
- Use the brief and email for employer requirements. Preserve the distinction between required behavior, chosen design and verified implementation. Revisit the PDF only to settle a requirement question.
- Work on one reviewable behavior at a time. Before editing, locate the active route, migration, UI or test with a targeted search. Skip generated output, lockfile contents and dependency trees unless diagnosing them.
- Keep one authoritative schema in migrations and one public API contract in OpenAPI once implemented. Update planning text only when a decision changes. Avoid copying endpoint lists into every README.
- Every tenant query needs the authenticated tenant scope. Every gated action needs server-side authorization. Parameterize SQL, allowlist mutable fields and keep passwords, tokens and deployment secrets out of source and logs.
- Prove changes with the smallest relevant check. Run the full integration suite and frontend build before submission. Label results as observed only after running the check. Record a failed check and its current cause.
- End a work session by replacing the current state, evidence and next action in CONTEXT.md. Prefer five short lines to a chronological log. Report changes, verification and blockers in a few lines.
- Keep private study notes and the employer's brief outside the public application repositories. Only send email or publish under the candidate's account when authorized.
