# Security model

## Exam practice

The session, membership and role rules cover the practice API. Booking and submission use owner-scoped database transactions and the existing study row policies. Paper content and submitted responses use the configured integration encryption key. The exam name, schedule, number of objective questions and score remain regular study metadata. Keep sensitive details out of titles.

Document text is untrusted. The reader limits size, format, extraction time and page count. No uploaded instruction triggers a tool or external action. Original files are discarded. A scheduled paper retains excerpts, answer keys and submitted answers until the user removes the test. Audit events record extraction, booking, submission and study deletion without the source text. PDF downloads can contain private excerpts and solutions. The user controls copies saved outside NEXUS.

## Phase 12 review

This is a code and configuration review with local regression tests. A public rollout still requires the [release gates](../phase-12-completion.md) and [operator controls](../operations.md).

| Boundary | Enforced in this profile | Residual risk or operator check |
| --- | --- | --- |
| Session and browser | Hosted enrollment requires an operator terminal. Argon2, hashed opaque tokens, a fixed 30-day limit for remembered browsers or a 30-minute renewable window with an eight-hour ceiling, Secure/HttpOnly/Strict cookies, an exact origin and a required write header protect browser sessions. Hosted script nonces, frame denial, inert rendering and no-store responses reduce exposure. | Verify actual TLS, callback cookies and revocation in staging. Inline styles remain enabled. MFA, self-service recovery and identity verification are absent. |
| Ownership and queries | Typed inputs, bound SQL values, owner predicates and transaction-local row policies protect private data. Runtime grants are restricted to mapped tables and schema version reads. Registry and version are read-only, audit rows are append/read only. | Users and sessions require lookup before owner context. The trusted API sets the owner. Do not expose SQL access or grant the runtime role to users. |
| Files and deserialization | Size, format, parser limits and owner-scoped versions apply. Filenames are metadata. Parse document content as data. Stored originals and provider credentials use the server encryption key. | Searchable content and other records can be readable to database operators. Require volume and backup encryption, parser isolation and independent malware controls before accepting untrusted public uploads. Never load user-supplied model artifacts. |
| Providers | Fixed callbacks, scoped OAuth flows and signed GitHub deliveries are independent of browser authentication. Compatible routing requires an operator-selected HTTPS host. Provider credentials stay on the server. | Restrict outbound DNS and traffic on the host. Host pinning alone cannot prevent private address resolution. Verify actual grants, webhook delivery, disconnect and rotation. |
| Agents | Untrusted emails, pages and passages provide evidence only. A provider sees an opted-in instruction and returns typed routing hints with a 300-token output ceiling. Local authorization, registry settings, scope checks and approval state govern execution. | Review the instruction before opting in. A model response, workflow report or prepared handoff cannot prove an external effect. Reconcile uncertain actions at the provider before retrying. |
| Availability and logging | Per-process rolling IP limits, per-owner model and library budgets, limited concurrency, SQL deadlines and bounded retries. Hosted request events contain method, status and duration. Errors avoid input echoes and SQL parameters. | Keep access logs off and restrict infrastructure logs. Test incident alerts and retention. Do not log URLs with callback codes, cookies, prompts, file content or request bodies. |

Review [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) when connecting an external collector. Scan results apply only to the revisions, packages and rules tested.

## Local trust boundary

The local profile supports separate accounts on a trusted computer. Keep all ports on loopback. Local registration is open. Do not expose the app on a shared network or through a tunnel.

### Scheduled work and approvals

Only signed-in owners can define and activate routines. The existing origin, request header, size and process-local IP limits apply. Workers set transaction-local ownership, use the specialist registry and select tools from a closed list. Database policies also apply to worker sessions. Signed GitHub webhooks signal a refresh through the existing GitHub App. There is no public workflow event ingestion route. Provider content cannot add a tool, change a dependency or authorize an action.

Definitions, checkpoints and notice text use the existing encryption key. Metadata including timing, event type, status, opaque IDs and source fingerprints remains queryable. Reports can retain sensitive summaries after disconnecting a provider. Knowledge citations resolve against current indexed versions. Keep the key and backups separate. There is no automatic workflow retention policy.

Approvals bind an exact proposal, run, version, step and expiry. The decision endpoint locks the run, checks the proposal digest and consumes the pending state atomically with a local task or document submission. Rejection and expiry cancel the execution. The workflow worker cannot send messages, change calendars, apply for jobs, write to GitHub, delete files, transact or deploy. Sending a report requires the [existing Google review flow](../google-setup.md). Review copied content and recipients carefully. A workflow approval never grants a provider permission.

### GitHub and developer data

Use a dedicated [read-only GitHub App](../github-setup.md). Keep client secrets and webhook secrets server-side. A ten-minute encrypted callback cookie binds the OAuth state to the initiating local session and PKCE verifier. Refresh rotation persists separately from later API reads. Use the existing no-access-log startup commands. Never record authorization codes, raw webhook bodies, signed download URLs, credentials or prompt contents in logs.

GitHub reads are constrained to selected installation repository IDs. Treat descriptions, README text, paths, PRs and issue titles as untrusted data. The client renders text and constructs repository links from validated names. Diagnostic explanations use a fixed vocabulary. Pattern-based redaction of repository content is incomplete. Check prompts for sensitive information before sharing. The app never checks out or executes repository code.

Handoff decisions lock one owner-scoped row, verify a payload digest and enforce a 30-minute deadline. Clipboard approval authorizes no external action. GitHub write operations have no API executor. Disconnect attempts grant revocation, then clears local GitHub data even if remote confirmation fails. An upstream permission change alone does not erase saved local history. See the guide for separate installation removal and retention.

### Private knowledge

The signed-in owner's identity scopes every read and mutation, including chunk retrieval, previews and background jobs. Forced PostgreSQL owner policies and composite foreign keys constrain collection and document relationships. Raw file bytes, section labels and passage contents use the existing Fernet key. File and collection names, hashes, lengths, vectors and indexing metadata remain visible to the database administrator. Treat embeddings and backups as sensitive.

The [parser](../../backend/app/knowledge/extract.py) works on bounded in-memory input in a cancellable child process. No Office macros, formulas, scripts, attachments or embedded URLs are executed. Display passages as text only. The worker shares host privileges and has no hardened operating system sandbox or antivirus. Keep the installation local. Use only material you have permission to process.

Only opaque IDs enter saved knowledge results. The signed-in chat reader resolves them against current indexed chunks. Deletion cascades to jobs and chunks. Aggregates, audit IDs and user-authored prompts remain. Previously displayed copies and external database backups have independent lifetimes. See [retention details](../knowledge.md).

### Financial research

Financial source checks use fixed HTTPS endpoints, publisher access rules, response limits and request spacing. Imported URLs are browser links only. Treat titles, excerpts and manually classified sources as untrusted, even when they name an official institution. XML declarations for external documents and entities are rejected. No financial transaction or external notification tool is available. Gmail subjects and senders are private leads and are excluded from reports and exercises.

Fernet protects finance preferences, publication payloads and exercise contents. Timing, hashes, provider identifiers, source status and shared study and research records remain readable to trusted database administrators. A report may retain an excerpt after a revision. Restrict backups accordingly.

### Current controls

- Passwords use Argon2id through argon2-cffi. Login checks a dummy hash for unknown addresses and returns the same failure message. Registration conflicts can reveal an existing email. Password changes require the current password and revoke all existing sessions.
- The browser receives a random 32-byte token in an HttpOnly, SameSite=Strict cookie. PostgreSQL stores the SHA-256 digest. Renewal replaces the token under a lock, invalidates the old token and keeps the original absolute deadline. The login form requests 30 days by default, including external sign-in through an encrypted, short-lived proof. Unchecking the option or omitting the flag in the API selects 30-minute windows for up to eight hours. Account deadlines and membership checks still apply on the server. A remembered browser grants anyone using that browser profile access until revocation or expiry. Logout removes the active session. No session token is stored in Web Storage. The browser uses a timestamp only to notify other tabs.
- Secure cookies are the server default. The local environment sets `COOKIE_SECURE=false` for HTTP loopback. HTTP cannot protect against a compromised computer or a malicious local service sharing the host. Use only the documented local URLs.
- The browser origin must match http://127.0.0.1:3001. Non-browser callers can omit Origin. Writes require a custom header and a valid session except registration and login. JSON writes have a 16 KiB declared-size limit, increased to 64 KiB for resume, GATE and RBI requests. Each API process allows 20 registration, login or password requests combined per client address per minute and 180 other API requests. These in-memory counters reset at restart.
- Authorization derives ownership from the session. API lookups hide unowned resources with 404. PostgreSQL forces owner policies on 31 tables including the profile, tasks, integrations, approvals and workspace and chat run tables. User, session and shared agent lookup are outside these policies. The current development database owner can modify the schema. Application code and trusted database administrators remain inside the trust boundary.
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

### GATE data

The session determines ownership. Profiles, materials and attempts have forced owner policies, and composite foreign keys prevent mismatched owners. The application encrypts settings, progress, tutor turns, note text, imported questions and test payloads with the existing integration key. Metadata including paper, year, timestamps and fingerprints remains queryable. Study entries, reports, chat history and backups have separate retention and can contain topic names and results. Removing an import leaves submitted snapshots intact.

Document imports reuse the bounded Career parser. Treat files as untrusted and use authorized material. Imported links are HTTPS references opened by the reader. No backend fetch, code execution or model instruction follows from a note. Imports cannot assert official status. Live test responses omit the key and solution. Prior attempts and public PDFs remain accessible to the learner. This is self-study software without proctoring. Mail mentions never set exam dates and the dedicated Google review executor retains exclusive calendar write access.

## Career data

- The authenticated resume endpoint streams up to 3 MiB and accepts up to 15 distinct versions per owner. It checks the filename extension, content type and file structure. TXT requires UTF-8. PDF requires selectable text, at most 25 pages, no password and no embedded files. DOCX inspection limits archive size, rejects common macro and embedded-object indicators and reads only document XML for text. The parser rejects over 100,000 extracted characters. Two process slots and a 15-second parsing timeout limit concurrent work. This is structural validation. There is no antivirus service or OS-level sandbox. Only open originals you trust.
- The existing Fernet key protects filenames, originals, extracted text, corrected profiles, settings, reports, tracking fields and event details. File hashes, dates, review flags, board identifiers, monitor counts, public listing content and existing opportunity fields including notes remain queryable. Keep sensitive details out of notes. Losing the key makes encrypted fields unreadable.
- Deleting a resume removes its stored version and clears the current tracker link. Earlier event snapshots can retain the version ID. Deleting an opportunity cascades to its events. Reports, chats, downloaded copies, separate reviews and backups have independent lifetimes. Career reports retain aggregate mail counts by category. Live matches read the owner's existing Gmail cache without copying the mail into job history.
- The backend accepts a board slug and provider from a fixed list. Only the Greenhouse and Lever API hosts receive requests. No credentials, resume, profile or application data go to the boards. Requests check robots rules, space requests per host, refuse redirects and limit responses. Source content and matches are untrusted. NEXUS never visits application URLs automatically. Review the employer domain, recruiter, terms and dates yourself.
- Drafts are local. Only the Google review executor may send an exact reviewed email. The application has no submission executor. Neither listing text nor an incoming message grants permission or advances the application stage.

### Document processing

- Research Library accepts a temporary PDF separately from stored Career resumes. The API checks media type, PDF signature and streamed byte count. The supplied filename is a display label and is never used as a path.
- At most two searches run per API process. Each worker checks the PDF type, password requirement, page count and normalized character count. The coordinator limits search time to 20 seconds. A child process is not a security sandbox. Parsing can consume resources before text limits apply. Use trusted PDFs locally.
- The interface renders excerpts as text. No document instructions are executed, links fetched or data sent to a model. A quote proves only that text was found. Verify important claims against the original source.
- Research search persists neither the PDF nor the search query. Successful search responses use `Cache-Control: no-store`. Run logs contain identifiers, status and result counts. Keep request headers, bodies and excerpts out of diagnostics. Memory, OS swap and local browser behavior are outside this retention guarantee.

## Planned external authorization

Deny by default. Enforce authenticated identity, ownership, role and active integration scopes before every operation. Read-only analysis, public research, job discovery, notes and reports may run within existing grants. Start Gmail with read-only OAuth. Require a separate grant and approval for mailbox changes.

For a consequential operation, display the requesting agent, service, action, affected data, proposed changes, risk and expiry with **Approve** and **Reject** controls. Bind consent to the owner and immutable payload digest. Recheck identity, scope, target, expiry and payload at execution. Consume approval once atomically. Reject stale, revoked, changed or replayed requests and log the decision. Never auto-submit applications or auto-merge code.

This covers sending or forwarding messages, archiving or deleting mail, submitting applications, changing important calendar events, modifying files, pushing or merging code and deploying to production. Only explicitly reviewed Gmail sends and new primary calendar events have external executors.

## Gates before expanding hosted access

- Verify identity, recovery, TLS, callback allowlists, key rotation, revocation and role enforcement. Keep secrets outside Git.
- Verify migration and runtime privileges on the managed database, cover remaining identity tables and rehearse full restoration and deletion. Encrypt backups.
- Isolate parsers with CPU, memory, time and network limits. Verify deadlines, rate limits, screening, quotas and dependency scans under load.
- Treat emails, web pages, retrieved text and model outputs as untrusted. Validate tool arguments and citations. Restrict outbound destinations and redirects, block private and metadata addresses, and recheck resolved addresses to prevent SSRF.
- Test malicious instructions, missing citations, expired approvals, revoked credentials, provider outages and duplicate executions. Record redacted audit events with limited retention and alert on failures.

Design references include [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) and [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).
