# Central AI orchestrator

## Phase 9 knowledge requests

The existing Research agent has a read-only `research.knowledge` tool with the `own:knowledge` permission and document, chunk and collection model scope. Ask about uploaded material, personal notes or a named collection. For example, ask “Find database indexing in collection \"Lectures\"”. An unknown or ambiguous explicit name returns a clarification. The handler does not widen the query to other collections.

The coordinator can run private retrieval alongside Career, GATE or RBI steps. It presents the evidence together with specialist results. Each specialist retains its own permissions. Google and approval flows stay separate. A stored source contains opaque identifiers. The chat reader resolves the current passage, document title, version, page and section under the signed-in owner's policy. Removed or retired passages cannot be recovered from an earlier answer. Only user-entered prompts go into normal conversation history. The routing provider receives no retrieved text.

## Phase 8 financial requests

`rbi.sources` retains the existing references permission. Its model scope includes the owner's financial releases, bookmarks and profile timezone. The coordinator can run it alongside explicit GATE and Research requests. Finance-only practice instructions avoid an unrelated GATE plan. Search uses publisher, topic, date and terms. For a request about the latest release the agent indicates that coverage is limited to saved evidence. The response cites up to five records. Missing matches fall back to the earlier saved-reference workflow with a coverage warning.

The tool returns a typed practice proposal when requested. Starting it requires the user to click in chat. The API checks eligibility and availability again. Agent execution cannot fetch arbitrary sites, inspect raw Gmail, enable scheduling, send messages or make financial transactions. All publisher excerpts are data. See [source handling](../financial-sources.md).

## Phase 7 study requests

The existing `gate.plan` handler reads the owner's profile, study log, GATE settings and attempts. Without an exam profile it retains the study-log plan. With a profile, “Create my study plan for this week” considers study days, unavailable dates, remaining time and topic priorities. “Explain this concept from the beginning” uses the latest Tutor topic if one exists. “Analyze my mock test” and “Show my weakest subjects” use submitted attempts.

“Give me 20 difficult practice questions” produces a typed practice proposal. “Test me on the topics I got wrong yesterday” restricts the retry to unresolved errors in the owner's previous local day. Starting the attempt requires a separate user action. The server rebuilds the eligible pool and sets the deadline. The agent cannot submit answers, access imported note bodies, update a calendar or change exam dates. No model grades responses.

## Phase 6 tools

The coordinator registers read-only Career tools in [the plan](../../backend/app/orchestration/plan.py) and checks model access in [the handlers](../../backend/app/orchestration/agents.py). `career.list` filters local opportunities, including synced listings. `career.rank` uses the confirmed profile or workspace skills, Career preferences and dated listing evidence. `career.resume` returns section gaps and reports missing review when no version is confirmed. `career.practice` selects the first ranked role for practice prompts.

Try “Compare my resume with job requirements” or “Prepare job interview questions.” Use Discovery to refresh a board. Upload, profile confirmation, tracker edits and recruiter reviews stay in the authenticated UI. The optional classification provider receives no attached resume, source record or generated kit.

## Phase 5 tools

The same seven specialists share the registry. A linked account enables the Email specialist. `email.summary` and `email.draft` filter the owner's synced cache and show up to ten matching excerpts or suggestions. `career.mail` and `career.interview` consume only the preceding email result. `productivity.calendar` reads the primary snapshot and availability window. When asked for an interview plan it depends on Career. `productivity.event` prepares a one-hour suggestion for a supported today or tomorrow request. All these tools run read-only. See [tool handlers](../../backend/app/orchestration/google_tools.py).

The user can edit an event suggestion or a local response in the dashboard. Submitting the form creates an encrypted review. The [two external actions](system-design.md#phase-5-google-integration) have no agent decision tool. Retrieved text never becomes another instruction or an input to the optional remote classifier.

Open **Assistant** in the signed-in command center. Enter submits the instruction and Shift+Enter adds a line. Use Auto route to infer intent or select an agent. The default routes run locally without vendor credentials. Every conversation belongs to one account.

![Assistant showing a two-step execution plan and saved conversation in an isolated test account](../assistant.png)

## Example conversation

This example assumes the user has an unfinished GATE topic and a task with a deadline. The actual titles, dates and available minutes come from their records.

> **You** — Plan GATE revision and today's priorities.
>
> **NEXUS** — Shows the remaining study minutes allocated to unfinished topics or weak results and a separate list of open tasks due through today.
>
> **You** — What about tomorrow?
>
> **NEXUS** — Repeats the previous study and priority calculations for tomorrow in the profile time zone.
>
> **You** — Review completed tasks.
>
> **NEXUS** — If there are completed tasks, creates a ten-minute review of the exact snapshot. Open Approvals to inspect the titles, approve deletion or reject it. If none are complete, no request is created.

The date follow-up reuses only the previous successful study or priority routes in that conversation. This is limited context. Other instructions are classified independently. Neither previous answers nor retrieved evidence can propose a new tool call.

## Request path

```mermaid
flowchart TD
  UI[Dashboard Assistant] -->|POST message| API[FastAPI session and ownership checks]
  API --> Policy[Local intent and permission policy]
  Policy -->|Unclear and opted in| Model[Optional structured routing hint]
  Model -->|Validated agent names only| Plan[Server task planner]
  Policy -->|Known intent| Plan
  Policy -->|Forbidden action| Block[Record blocked result]
  Plan --> State[(PostgreSQL conversations, messages and chat runs)]
  State --> Manager[Execution manager]
  Manager -->|Ready dependencies| Registry[Registered agent and tool checks]
  Registry -->|Scoped read| Local[Owner records in read-only transactions]
  Registry -->|Explicit cleanup request| Review[Existing approval manager]
  Review -->|Human decision and revalidation| Tasks[Task snapshot]
  Local --> Report[Structured results and evidence]
  Review --> Report
  Report --> State
  UI -->|Poll run or load history| API
  API -->|Read owned runs| State
```

The FastAPI [coordinator](../../backend/app/coordinator.py) exposes the original PDF dispatcher and the [chat router](../../backend/app/orchestration/chat.py). The browser polls authenticated run endpoints. It never connects directly to the database or model.

- **Classify and plan.** [The registry and planner](../../backend/app/orchestration/plan.py) map constrained agent identifiers to tool names, permissions, dependency edges and typed input and output contracts. An unrecognized instruction asks for clarification. Local write restrictions precede routing.
- **Execute.** [The manager](../../backend/app/orchestration/execution.py) runs independent reads concurrently. A career strategy first filters recent saved listings, compares listed skills, searches user-supplied company references for shortlisted roles and then proposes next steps. All communication passes through typed results. A failed dependency skips its dependents. Other completed branches remain visible.
- **Constrain context.** [Specialists](../../backend/app/orchestration/agents.py) read only their allowed tables through owner-filtered queries with transaction-local row security. Each read gets a separate database session, the instruction and the results of its declared dependencies. Saved text is untrusted. A linked page opens only when the user clicks its link.
- **Preserve state.** [Revision 0003](../../backend/migrations/versions/0003_chat_runs.py) adds one owner-protected table, updates the seeded local capabilities and preserves previous tables. The run ID identifies the user message. A conversation has a starting agent, with productivity as the default for unresolved requests. Actual routing is stored per run. Terminal checkpoints save the assistant message and audit event together. Stored traces include tool names, dependencies, attempts, results and available usage counters.
- **Limit work.** One active run and twelve new instructions per minute per account. Request UUIDs deduplicate retries. The existing API limits also apply. Each read has a four-second deadline and one transient retry. A PostgreSQL statement has a 2.5-second limit. Model hints have two attempts of at most five seconds each. The execution budget is 35 seconds.
- **Recover.** Work runs in the existing API process. Cancellation and completion lock the same row. A cancelled run discards late results. An in-flight read or model request may finish and incur cost. An interrupted run older than 60 seconds becomes failed on its next status, history or new request check. Resubmit with a new UUID. There is no persistent worker queue or automatic replay of writes.

## Capability boundaries

| Agent | Available locally | Unavailable |
| --- | --- | --- |
| Career | Rank up to ten recent local matches, show up to five, check resume sections, prepare practice questions and suggest a strategy. | Refreshing a board from chat, verifying employers and submitting applications |
| GATE | Study plans, supported concept explanations, weak areas, mock analysis and practice proposals | Open-ended tutoring and calendar writes |
| RBI | Compare dated financial evidence, explain caveats, propose Grade B exercises and search private references | Guaranteed real-time policy coverage, official grades or transactions |
| Developer | Review local tasks and current saved GitHub summaries. Combine with Research for uploaded material. | Network sync, diff inspection from chat, external writes and Codex execution |
| Email | Search authorized summaries and prepare reply text | Automatic sending or mailbox edits |
| Research | Search saved references, temporary PDFs and private indexed documents. Inspect cited passages. | Live web discovery and free-form model synthesis |
| Productivity | Plan dated and undated tasks and propose a completed-task review | Automatic event creation |

## Permissions and privacy

The developer tool records opaque repository references. The viewer resolves them to currently selected repositories under the session owner and renders recent activity alongside local projects. Removing a selection withdraws that evidence from chat. Developer tools cannot read credentials or approve handoffs. The [developer page](../github-setup.md) handles explicit repository selection, diff inspection and handoff decisions.

Only a narrowly matched instruction such as **Review completed tasks** can create a cleanup proposal. The existing endpoint binds it to the authenticated owner, action, task IDs, titles and update times. An authenticated human must decide it. Approval locks and revalidates the current session, expiry and task snapshot before deleting anything. A stale, replayed, expired or unowned approval cannot execute. Agent handlers have no decision tool.

Sending messages, applications, calendar writes, file changes, GitHub writes and deployments require scoped integrations and explicit user approval. Only the Google review route can execute approved sends and event inserts. Recognized commands are blocked. Even if classification misses a phrase, the allowlist has no external write tool. Prompt text cannot add permissions. No external approval is queued for an unavailable service.

Messages, results, evidence labels and links persist in PostgreSQL, including snapshots of data later edited or removed from workspace lists. Google result traces are encrypted and expire after a day. Ordinary chat history and the user's original prompts persist. Do not paste credentials, private access links or sensitive attachments. PDF searches remain transient. Logs and audit events omit raw instructions and results.

## API

Use the existing session cookie and send `X-Nexus-Request: 1` on writes. IDs are UUIDs. Chat request fields are validated and unknown fields are rejected.

| Endpoint | Purpose |
| --- | --- |
| `POST /v1/chat/messages` | Send `instruction` and a new `request_id`. Optional fields are `conversation_id`, `agent` and `use_model`. Returns 202 and a run ID. Reuse the same UUID and body on transport retry. |
| `GET /v1/chat/conversations?offset=0` | Most recently updated threads, up to 50 at a time |
| `GET /v1/chat/conversations/{id}/messages?offset=0` | Latest 25 instruction and response pairs in chronological order. Increase the offset for earlier pages. |
| `GET /v1/chat/agents` | Tools, availability, permissions, shared schemas and configured routing provider. The original agent endpoints remain available. |
| `GET /v1/chat/runs/{id}` | Status, plan, response, evidence, provider usage and current approval state |
| `GET /v1/chat/runs/{id}/plan` and `GET /v1/chat/runs/{id}/result` | Individual steps or the structured trace |
| `POST /v1/chat/runs/{id}/cancel` | Cancel queued or running work |
| `GET /v1/approvals/{id}` and `POST /v1/approvals/{id}/decision` | Inspect the proposal and approve or reject it through the existing authenticated flow |

Poll while status is `queued` or `running`. Terminal states are `completed`, `partial`, `unavailable`, `blocked`, `clarify`, `failed` and `cancelled`. Completing a proposal step is separate from approving it.

## Optional provider configuration

[Local startup and migrations](../setup/local-development.md) work with the existing Phase 3 environment. Configure these optional variables in the root `.env` and restart just the API, or rebuild Compose. Never set provider keys in the web app.

| Variable | Use |
| --- | --- |
| `NEXUS_PROVIDER` | Defaults to `local`. Choose `openai` or `compatible` to enable the optional routing checkbox. |
| `NEXUS_MODEL` | A model available to the configured account that supports strict JSON Schema output over Chat Completions |
| `OPENAI_API_KEY` | Server-side key for OpenAI only. API access and billing are separate from a ChatGPT subscription. |
| `NEXUS_COMPATIBLE_URL`, `NEXUS_COMPATIBLE_KEY` | Complete trusted HTTPS Chat Completions endpoint and its own key for a compatible provider |
| `NEXUS_INPUT_PRICE`, `NEXUS_OUTPUT_PRICE` | Optional USD rates per million tokens. Both rates and the returned usage counts are needed for an estimate. |

The [provider adapter](../../backend/app/orchestration/provider.py) sends only the current instruction and a fixed classification prompt when the user opts in for an unclear instruction. A server operator enabling a provider makes the same configured account available to local users. Set spending limits before enabling it. Returned agent names must pass the schema. Missing configuration, refused or malformed output and exhausted retries fall back to local handling. Usage reflects the successful returned response only. Failed attempts may still be billable.

The HTTP adapter was tested with simulated responses. Live provider compatibility, billing and grants require separate verification. See the [OpenAI developer quickstart](https://developers.openai.com/api/docs/quickstart) and [structured output guide](https://developers.openai.com/api/docs/guides/structured-outputs).
