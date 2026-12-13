# Security model

## Local trust boundary

Phase 1 is for a single user on a trusted computer. Bind both services to loopback. Anyone who can reach the API can call it. Browser origin and host checks do not authenticate local processes. Do not expose the ports through a tunnel, public host or shared network.

- Only the research search route accepts documents. The API checks media type, PDF signature and streamed byte count. The supplied filename is a display label and is never used as a path.
- At most two searches run per API process. Each worker checks the PDF type, password requirement, page count and normalized character count. The coordinator limits search time to 20 seconds. A child process is not a security sandbox. Parsing can consume resources before text limits apply. Use trusted PDFs locally.
- The interface renders excerpts as text. No document instructions are executed, links fetched or data sent to a model. A quote proves only that text was found. Verify important claims against the original source.
- The app writes no document or query database. Successful search responses use `Cache-Control: no-store`. Run logs contain identifiers, status and result counts. Keep request headers, bodies and excerpts out of diagnostics. Memory, OS swap and local browser behavior are outside this retention guarantee.

## Planned authorization

Deny by default. Enforce authenticated identity, ownership, role and active integration scopes before every operation. Read-only analysis, public research, job discovery, notes and reports may run within existing grants. Start Gmail with read-only OAuth. Require a separate grant and approval for mailbox changes.

For a consequential operation, display the requesting agent, service, action, affected data, proposed changes, risk and expiry with **Approve** and **Reject** controls. Bind consent to the owner and immutable payload digest. Recheck identity, scope, target, expiry and payload at execution. Consume approval once atomically. Reject stale, revoked, changed or replayed requests and log the decision. Never auto-submit applications or auto-merge code.

This covers sending or forwarding messages, archiving or deleting mail, submitting applications, changing important calendar events, modifying files, pushing or merging code and deploying to production. These actions are unavailable in Phase 1.

## Gates before hosting

- Add secure sessions, CSRF defenses, OAuth state and PKCE, narrow redirect allowlists, encrypted tokens, key rotation, revocation and role enforcement. Keep secrets outside Git.
- Enforce PostgreSQL row-level security with non-bypass roles and cross-owner tests. Protect object storage, encrypt backups and rehearse restore and deletion.
- Isolate parsers with CPU, memory, time and network limits. Add request deadlines, per-user rate limits, malware screening, upload quotas and dependency vulnerability checks.
- Treat emails, web pages, retrieved text and model outputs as untrusted. Validate tool arguments and citations. Restrict outbound destinations and redirects, block private and metadata addresses, and recheck resolved addresses to prevent SSRF.
- Test malicious instructions, missing citations, expired approvals, revoked credentials, provider outages and duplicate executions. Record redacted audit events with limited retention and alert on failures.
