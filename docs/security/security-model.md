# Security model

## Local trust boundary

Phase 5 supports separate accounts on a trusted computer. Keep all ports on loopback. Local registration is open. Do not expose the app on a shared network or through a tunnel.

### Current controls

- Passwords use Argon2id through argon2-cffi. Login checks a dummy hash for unknown addresses and returns the same failure message. Registration conflicts can reveal an existing email. Password changes require the current password and revoke all existing sessions.
- The browser receives a random 32-byte token in an HttpOnly, SameSite=Strict cookie. PostgreSQL stores the SHA-256 digest. Renewal replaces the token under a lock, invalidates the old token and keeps the original eight-hour deadline. Each window lasts at most 30 minutes. Logout removes the active session. No session token is stored in Web Storage. The browser uses a timestamp only to notify other tabs.
- Secure cookies are the server default. The local environment sets `COOKIE_SECURE=false` for HTTP loopback. HTTP cannot protect against a compromised computer or a malicious local service sharing the host. Use only the documented local URLs.
- The browser origin must match http://127.0.0.1:3001. Non-browser callers can omit Origin. Writes require a custom header and a valid session except registration and login. JSON writes have a 16 KiB declared-size limit. Each API process allows 20 registration, login or password requests combined per client address per minute and 180 other API requests. These in-memory counters reset at restart.
- Authorization derives ownership from the session. API lookups hide unowned resources with 404. PostgreSQL forces owner policies on eighteen tables including the profile, tasks, integrations, approvals and workspace and chat run tables. User, session and shared agent lookup are outside these policies. The current development database owner can modify the schema. Application code and trusted database administrators remain inside the trust boundary.
- Audit inserts record account, authentication, session, profile, task, preferences, opportunity, study, reference, project and decision events. Anonymous failures have no owner. There is no API to update audit events. Audit entries omit passwords, tokens, email addresses, task text and search terms. Approval snapshots **do** retain the reviewed task titles and IDs after task deletion. Retention and automated session cleanup remain open.
- Integration fields use authenticated Fernet encryption through the SQLAlchemy column type. Google connections are opt-in. Keep the environment key separate from backups. Key rotation and external secret storage are pending.
- The only batch approval operation clears up to 50 completed local tasks at a time. The caller cannot submit arbitrary execution payloads. Approval expires in ten minutes. The server locks the owner's request and rechecks task IDs, completion states, titles and update times before deletion. The decision and changes commit together. There is no general-purpose external executor.
- Treat job and research links as untrusted. Only HTTP and HTTPS links without embedded credentials are accepted. Links open in a separate tab with referrer and opener disabled. The API never fetches these URLs. Avoid saving secrets or private access links in notes or URL fields.

### Chat execution

- The server owns the plan, dependencies and tool names. The client supplies text, an optional registered agent and a request UUID. Read tools use scoped owner queries and read-only database transactions. Untrusted text never grants authority. Agent tools have no external write handlers. Chat can propose an existing completed-task review only on a narrowly matched request.
- Run IDs and conversation IDs are checked against the authenticated owner. A cancelled or expired run cannot publish late results. Audit events identify the owner, run and lifecycle outcome. Chat messages and traces persist separately, with separate expiry for Google results. They may include excerpts of private workspace records even after an original record is removed.
- The server enforces one active run per account and twelve new runs per minute. The optional classification provider can receive only the current instruction with user opt-in when the local classifier has no match. Configure only trusted endpoints and review their privacy and pricing before enabling them. Invalid provider replies cannot select unregistered tools. See [execution limits and provider settings](../architecture/orchestration.md).

### Google data

- The fixed loopback callback requires a ten-minute HttpOnly Lax cookie containing an authenticated owner and nonce, a matching encrypted pending state and an active initiating login session. The login cookie stays Strict. The API uses S256 PKCE, a confidential web client and offline consent. A different Google address cannot replace a linked account through incremental consent. Revoke before switching accounts.
- Fernet protects the provider token bundle, verifier, cursor, event and briefing snapshots, mail facts, review payloads and Google tool result traces. Application code and anyone with both the database and encryption key can read them. Owner IDs, Google message identifiers, classification, unread flags, timestamps and review states are queryable metadata. User-written chat prompts persist normally. Avoid pasting private content into prompts.
- The app retains at most 250 Inbox summaries from the last 30 days. HTML is reduced to text. No attachment endpoints, remote images, links, scripts or message instructions are executed. Large inline responses stop at 4 MiB with a metadata fallback for Gmail. Message text returned on demand is transient. Header and content heuristics cannot verify sender identity or reliably detect fraud.
- Calendar snapshots and Google result traces expire after a day. Each daily briefing replaces the previous one. Reviews expire after ten minutes and are removed a day after expiry. The running API performs cleanup. Disconnect attempts revocation and removes local integration data and private traces even if Google is unreachable. Audit event names and target IDs remain. Database backups have separate retention.
- Each decision locks the owner and encrypted review, checks the exact payload digest, account, session, deadline and extra permission, then records a durable one-use claim before a write. Event insertion rechecks primary-calendar availability and uses a stable event ID. Concurrent edits at Google may race this check. A crash or uncertain response can leave a claimed or unknown result. Check Google directly before retrying. NEXUS never automatically retries sends.
- Google requests use fixed HTTPS hosts, request timeouts, response limits and sanitized failures. Existing API limits apply along with a five-second sync cooldown per owner. An authorization failure pauses scheduled polling until reconnection. Keep callback query strings out of HTTP logs. See [setup](../google-setup.md).

### Document processing

- Only the research search route accepts documents. The API checks media type, PDF signature and streamed byte count. The supplied filename is a display label and is never used as a path.
- At most two searches run per API process. Each worker checks the PDF type, password requirement, page count and normalized character count. The coordinator limits search time to 20 seconds. A child process is not a security sandbox. Parsing can consume resources before text limits apply. Use trusted PDFs locally.
- The interface renders excerpts as text. No document instructions are executed, links fetched or data sent to a model. A quote proves only that text was found. Verify important claims against the original source.
- The app writes no document or query database. Successful search responses use `Cache-Control: no-store`. Run logs contain identifiers, status and result counts. Keep request headers, bodies and excerpts out of diagnostics. Memory, OS swap and local browser behavior are outside this retention guarantee.

## Planned external authorization

Deny by default. Enforce authenticated identity, ownership, role and active integration scopes before every operation. Read-only analysis, public research, job discovery, notes and reports may run within existing grants. Start Gmail with read-only OAuth. Require a separate grant and approval for mailbox changes.

For a consequential operation, display the requesting agent, service, action, affected data, proposed changes, risk and expiry with **Approve** and **Reject** controls. Bind consent to the owner and immutable payload digest. Recheck identity, scope, target, expiry and payload at execution. Consume approval once atomically. Reject stale, revoked, changed or replayed requests and log the decision. Never auto-submit applications or auto-merge code.

This covers sending or forwarding messages, archiving or deleting mail, submitting applications, changing important calendar events, modifying files, pushing or merging code and deploying to production. Only explicitly reviewed Gmail sends and new primary calendar events have external executors.

## Gates before hosting

- Add verified identities, account recovery, TLS, OAuth state and PKCE, narrow redirect allowlists, key rotation, revocation and role enforcement. Keep secrets outside Git.
- Separate migration and runtime privileges, cover remaining identity tables and test restoration and deletion. Protect object storage and encrypt backups.
- Isolate parsers with CPU, memory, time and network limits. Add request deadlines, per-user rate limits, malware screening, upload quotas and dependency vulnerability checks.
- Treat emails, web pages, retrieved text and model outputs as untrusted. Validate tool arguments and citations. Restrict outbound destinations and redirects, block private and metadata addresses, and recheck resolved addresses to prevent SSRF.
- Test malicious instructions, missing citations, expired approvals, revoked credentials, provider outages and duplicate executions. Record redacted audit events with limited retention and alert on failures.

Design references include [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) and [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).
