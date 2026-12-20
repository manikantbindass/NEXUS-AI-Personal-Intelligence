# Workflows and scheduling

[Setup](setup/local-development.md#phase-11-upgrade) · [Architecture](architecture/system-design.md#phase-11-workflows) · [Approval model](security/security-model.md#scheduled-work-and-approvals)

## Create a routine

1. Open **Workflows**. Choose a starter or **New workflow**. Set a name and write a clear reason for any proposed change.
2. Choose **Manual**, **Daily**, **Weekly**, **Monthly**, **Custom** or **Event**. All time-based starters use Asia/Kolkata. Choose an IANA zone such as Europe/London to follow local daylight saving.
3. Add operations. A new step waits for its predecessor. Select all necessary prerequisites or deselect them to run independently. The parallel limit is one to three. The builder supports twelve steps and fifty definitions per owner.
4. Select **Has evidence?** after a retrieval step to gate a branch on cited sources. If none of the selected steps returned sources, the condition and dependent chain are skipped. A resume comparison needs a direct **Job opportunities** input. A failed prerequisite blocks downstream work.
5. Choose **Save draft**, review the timing and activate. **Run now** starts a separate manual execution. **Pause** or **Deactivate** stops future triggers. Saving edits creates a new inactive version. Existing runs keep their original plan. Cancel them separately under **Runs**.
6. Open **Runs** to review saved results, source links, duration, retries and individual step logs. Summary counts cover all runs. Agent statistics refer to the displayed page. History times use your account zone. Scheduled times use each workflow’s zone.

![Two-step example with an approval before creating a task](workflows-builder-desktop.png)

[Phone editor](workflows-builder-phone.png) · [Library](workflows-library-desktop.png)

## Templates and evidence

| Default local time | Routine | Evidence and limits |
| --- | --- | --- |
| Every day 07:00 | Morning intelligence briefing | Important unread count, calendar times and conflicts, latest available weekly financial evidence, saved research links and unreported openings. Open Inbox for message details. |
| Every day 10:30 | Career opportunity intelligence | Configured Greenhouse and Lever boards, matching against a reviewed resume or profile, early-career and technical priorities and skill gaps. Never submits applications. |
| Monday to Friday 13:00 | Technical intelligence | Saved AI and software references, private retrieval and selected GitHub snapshots. Add **Save report to Knowledge** with the desired sources as prerequisites to request an archive. |
| Every day 19:00 | Evening learning review | GATE suggestions, seven days of recorded RBI activity and today's study and task totals. |
| Every day 21:00 | Tomorrow planning | Recent work, outstanding tasks, available calendar commitments and proposed priorities. |
| Monday 10:30 | Career report | Weekly shortlist, skill gaps and counts in the local tracker for two seven-day windows. This sample cannot establish wider market trends. |
| Wednesday 19:00 | Exam review | GATE revision, Grade B study, pending items and weekly activity. |
| Friday 13:00 | Project review | Selected repository snapshots, project progress, coding tasks, issues and learning suggestions. |
| Sunday 19:00 | Weekly review | Study days, completed and pending tasks, project evidence and next priorities. |

The coordinator uses the existing local tools. Inputs are filters or task descriptions. For example, enter `tomorrow` for Calendar, `week` for study totals, or a search phrase for Knowledge retrieval. The schedule zone controls the trigger. Google and specialist agents retain their own configured date boundaries. Missing integrations appear as unavailable in step details. A successful report can include a disconnected source. A failed tool call follows the retry policy.

Configure [Google](google-setup.md) for synced mail and calendar, [GitHub](github-setup.md) for selected repository data and [Knowledge](knowledge.md) for private citations. Keep source-specific sync jobs enabled when fresh data matters. Research uses saved references and indexed material. Financial evidence comes from existing imports and supported publisher checks. Check dates before relying on a report. Private text is resolved in the Knowledge viewer. Deleting or reindexing a document invalidates stale links. Archives contain the report text, excluding private passage text.

Career discovery uses configured boards and a five-minute cooldown after successful workflow checks. The shortlist considers up to 500 recent open records and shows up to five. The coordinator remembers up to 1,000 opportunity IDs per workflow after completion. Weekly comparisons intentionally revisit saved positions. Task completion counts use the update date of currently completed tasks. Changing a completed task can move it between periods.

## Approvals and notifications

The **Approvals** page displays the proposed action, purpose, agent, risk, version, exact change and expiration. A workflow can pause for a review, propose one local task or request a text upload to Knowledge. Confirming an upload queues indexing. Check the document status separately. Rejecting a step or leaving it pending for 30 minutes cancels the run. Earlier committed steps stay in place.

Open **Workflows → Notifications** from the workspace to mark items read or unread and visit the related execution. Disable routine notifications in the builder if desired. Approval and failure notices stay enabled. The workspace bell also counts unread notices. A custom update needs a message. The end of a successful routine always saves the report.

With Google connected, choose **Prepare email for approval** on a completed report. Check the recipient and the first 3,500 characters in the existing ten-minute Google review. Each run can request one email review, even if it later expires. Only the Google executor can send following an explicit approval and scope check. No unattended delivery is enabled.

## Scheduling and events

- Weekly uses selected weekdays. Custom supports up to six HH:MM values on selected weekdays. Duplicate times coalesce. A missing monthly date or nonexistent daylight-saving time is skipped. A repeated hour runs once at the first occurrence. Due times persist as UTC instants.
- When the worker returns after downtime, each overdue definition queues one catch-up run and advances to the next future slot. Reactivation schedules from now. Occurrences of the same workflow are serialized. Manual requests use a caller-provided UUID.
- Event selection is closed to known names. Google sync emits `gmail.important`. Selected repository refreshes emit `github.issue`, `github.pull` and `github.failure`. The existing verified GitHub webhook can prompt a refresh. The first sync can include pre-existing items. Local producers emit `document.uploaded`, `document.indexed`, `career.new`, `approval.requested` and `workflow.failed`.
- Triggers are signals. They do not pass provider text as instructions. Event workflows cannot run job discovery or archive reports. Their approvals and failures do not recursively produce more workflow events. Delivery uses the active subscriptions at dispatch, excludes events older than activation and deduplicates each event per workflow. The Events tab distinguishes ignored, pending, delivered and dead receipts. Delivered means queued. Inspect Runs for the outcome.

## Worker operations

The default API starts the PostgreSQL poller. Keep the machine awake, PostgreSQL reachable and the API process alive. Browser polling only refreshes views. For a separate worker, set `NEXUS_WORKFLOW_WORKER=0` on all API processes. In the same Python environment, from `backend`, run the following command.

```sh
python -m app.workflows.worker
```

The standalone entry point always runs the poller. `NEXUS_WORKFLOW_SECONDS` sets the idle interval in seconds, default 5, bounded to 1–60. Use the same application release, database settings, stable `INTEGRATION_KEY`, time-zone data and optional embedding configuration as the API. Keep the API running for the other Phase 1–10 sync and indexing loops.

For a future hosted installation, finish the [security prerequisites](security/security-model.md) first. Back up the database and key, stop old pollers, migrate once, then start the API and one supervised worker with automatic restart. Restrict egress to configured providers, synchronize clocks, use a non-bypass database role and protect secret injection. Monitor process uptime, database errors, overdue runs, repeated lease recovery and dead receipts. Allow at least 75 seconds for outstanding work before forced restarts. A forced exit may repeat a read after lease expiry. Verify an isolated manual workflow and one scheduled occurrence after release. No hosted runtime was provisioned.

## API

Use the existing NEXUS session cookie. Include `X-Nexus-Request: 1` and JSON on writes. Paths below are relative to `/v1/workflows`. See [OpenAPI](http://127.0.0.1:8015/openapi.json) for request schemas.

| Method and path | Purpose |
| --- | --- |
| GET root | Templates, operations, event vocabulary, definitions, counts, statistics and history. Zero-based query parameters `page`, `notices`, `events` select independent 15-row pages. |
| POST root | Save a definition as version 1. |
| PUT /{id}?version=1 | Save a new draft if the expected version still matches. |
| POST /{id}/state | Supply `version` and `status` of ACTIVE, PAUSED or DRAFT. |
| POST /{id}/run | Supply `version` and `request_id` UUID. Reuse the UUID when replaying a request. |
| GET /runs/{id} | Pinned definition, steps, logs, proposals and report. |
| POST /runs/{id}/cancel or /retry | Cancel a live execution or resume a failed execution on its active version. |
| GET /approvals | Unexpired workflow proposals for this owner. |
| POST /runs/{id}/decision | Send `decision` of approve or reject and the matching `fingerprint`. |
| POST /runs/{id}/email | Supply a `recipient` email to prepare a Google review. |
| POST /notices/{id} | Set the boolean `unread` field. |
| POST /events/{id}/retry | Requeue a dead receipt after correcting its cause. |

Example definition with zero-based dependency indices

```json
{
  "name": "Review study activity",
  "description": "Check today's study record before adding a revision task.",
  "schedule": {"kind": "daily", "timezone": "Asia/Kolkata", "times": ["19:00"]},
  "steps": [
    {"tool": "productivity.summary", "prompt": "today", "timeout": 15, "retries": 1},
    {"tool": "task", "prompt": "Review study notes", "after": [0]}
  ]
}
```

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No next time | Manual and event workflows only run on demand or on matching signals. Check activation and time zone. |
| Run remains pending | Confirm migration 0010, worker uptime, database access and whether an earlier run awaits approval. A claimed wave has a lease of its longest timeout plus 15 seconds. |
| Step fails | Inspect history for timeout, unavailable tool or denied access. Reads use 1–60 second timeouts with 0–3 retries after 5, 10 and 20 seconds. A timed-out read may finish in its thread, but cannot publish its late output. |
| Event marked dead | Four failed deliveries exhaust automatic dispatch. Correct the cause and retry from Events. Review the audit log and subscriptions. |
| Review conflict | Refresh, verify ownership, version and expiry. Check for a duplicate document or a previously prepared email. Never replay an uncertain external send. |
| HTTP 429 | Wait for the local rate window to clear. Multiple tabs share the same IP limit. |
