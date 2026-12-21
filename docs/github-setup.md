# Developer Intelligence · GitHub App setup

[Local setup](setup/local-development.md) · [Security model](security/security-model.md) · [Phase 10 report](phase-10-completion.md)

## Hosted configuration

Use a separate app per environment. Under the [hosted profile](operations.md), register `https://<domain>/v1/github/callback` and `https://<domain>/hooks/github`. Store app credentials and a distinct webhook secret in the API runtime file. Repeat read-only consent, repository selection, signature, revocation and disconnect checks on a dedicated test repository before enabling real data.

## Start locally

Keep the existing root `.env` and back up the database and `INTEGRATION_KEY` separately. New installations can use `python scripts/init_env.py`. Stop the API, activate the backend environment and run `alembic upgrade head` and `alembic check` from backend. The expected revision is `0009`. The app works without GitHub. The original portfolio editor and coding tasks remain available in Developer Intelligence.

## Connect one account

1. [Register a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app). For personal use restrict installation to your account. Set the homepage to `http://127.0.0.1:3001` and the authorization callback to `http://127.0.0.1:8015/v1/github/callback`. Use 127.0.0.1 consistently for both services. Start with webhooks disabled.
2. Enable expiring user tokens. The [user authorization flow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) uses state, S256 PKCE, a callback-only cookie and the initiating NEXUS session. [Revoking a grant](https://docs.github.com/en/rest/apps/oauth-applications#delete-an-app-authorization) also affects other tokens for the same user and app. Use a dedicated app. The server requires a refresh token and performs [token rotation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens) before expiry.
3. Choose the repository permissions below. Leave organization permissions, administration, secrets and every write permission disabled. Install the app on only the intended repositories. Approve any permission changes in the installation settings.
4. Put the **client ID** in `GITHUB_CLIENT_ID` and a generated **client secret** in `GITHUB_CLIENT_SECRET` in the root `.env`. Do not use the numeric app ID, a personal token or a private key. No new frontend variables are needed. Keep the existing encryption key. Restart the API or recreate the Compose API service.
5. Open **Developer Intelligence → Connect GitHub**. Verify the account and installation. Choose **Select repository**, pick an installation, choose a repository, then **Sync now**. Only an authorized installation repository ID is accepted. The repository list uses pages of 50. Up to 20 selected repositories per NEXUS account.
6. **Project** stores a local phase, blockers and manual milestones. Enable monitoring here for a check about every 30 minutes while the API runs. Refresh the view after a background check. **Reviews** inspects a selected open PR on demand. **Actions** displays sampled runs and deployment status. **Alerts** can mark a project's updates read. The overview bell refreshes when the workspace reloads.

| GitHub repository permission | Read access enables |
| --- | --- |
| Metadata | Installation repository selection and basic profile |
| Contents | Tree, README, selected manifests, branches, tags, contributors, commits and releases |
| Issues | Issue titles, classification and duplicate suggestions |
| Pull requests | Open PRs and changed files for the selected PR |
| Actions | Workflow history and failed job details |
| Checks | Optional failed check annotations |
| Deployments | Optional latest deployment states |
| Dependabot alerts | Optional dependency advisory evidence where GitHub makes it available |

Permissions are the intersection of the user's own access and the installation grant. Some fields may be absent. See [GitHub App installations](https://docs.github.com/en/rest/apps/installations) and [REST API permission requirements](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps).

## Monitoring and webhooks

Manual sync and scheduled polling work without an inbound endpoint. Keep the local server private. To test webhook delivery, expose **only** `POST /hooks/github` on an authenticated infrastructure boundary with HTTPS and a reverse proxy that preserves the raw body and signature, limits request sizes, disables payload logging and sets the upstream Host to 127.0.0.1. Never expose the entire API or development server. Do not configure public forwarding as part of local setup.

Generate a separate high-entropy secret of at least 32 characters. Configure the same value as `GITHUB_WEBHOOK_SECRET` and the GitHub App webhook secret. Select JSON and subscribe to push, issues, pull request and workflow run events as needed. [Signature verification](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries) checks the raw body against X-Hub-Signature-256 before JSON parsing. Up to 1 MiB per request. A matching monitored repository becomes eligible for an authenticated refresh. Consecutive identical bodies coalesce. The last body signature is retained, so this is not durable replay prevention. Delivery grants no authority to change a repository.

By default only job/step information and check annotations contribute to explanations. Set `GITHUB_READ_JOB_LOGS=1` to allow optional [job log](https://docs.github.com/en/rest/actions/workflow-jobs#download-job-logs-for-a-workflow-run) diagnosis. The API follows a single GitHub-provided redirect only to an HTTPS Azure Blob storage account, without forwarding credentials. It reads at most the first 256 KiB and emits a fixed diagnostic category. Unsupported locations or inaccessible logs fall back to annotations or the failed stage. Never enable HTTP debug logging around OAuth or signed downloads.

## Evidence and limitations

- A refresh samples the first 600 tree entries, the first 60 README lines up to 5,000 characters, four dependency manifests, 12 commits, 50 issue feed entries excluding PRs, 30 open PRs, 15 runs, three deployments, ten Dependabot alerts and 15 entries each for contributors, tags, branches and releases. Responses larger than 3 MB fail. These counts are sample sizes. The latest check is the most recent sampled run across branches. Repeated failures count matching workflow and branch within this sample. Only two failed runs receive additional diagnostic reads.
- Framework and documentation indicators use manifest, path and README text. An advisory affected range does not prove the deployed version is affected. Unknown versions stay unknown. Issue categories use local feature similarity. Duplicate suggestions compare title tokens. Roadmaps are suggestions. NEXUS does not run the repository, measure coverage or infer a completion percentage.
- Review checks the head SHA before and after requesting up to 50 files. The API inspects up to 3,000 patch lines per file, analyzes added lines, and reports up to 60 signals. Missing or truncated patches limit coverage. The Phase 9 encoder matches selected changed identifiers to local review questions. Static matches include line references where available. Severity is suggested triage. Always inspect the real diff.
- Under **Codex**, prepare a goal and optionally choose a private Knowledge collection. The prompt includes up to three matching excerpts from the saved README and previous roadmaps, plus metadata for up to three matching private documents. Review the instructions and references before approving. Approving enables a manual copy action. Paste only material appropriate for the destination. No automated Codex job, GitHub comment, edit, push, branch operation, issue mutation, release or deployment occurs. Record your own progress and completion report. NEXUS cannot attest to external execution.

## API

Except for the signed webhook and OAuth callback, use the existing session and `X-Nexus-Request: 1` for writes. The following routes start at `/v1/github`. Use local repository UUIDs for `{id}` and the GitHub PR number for `{number}`.

| Method and route | Purpose |
| --- | --- |
| GET root, POST /connect, GET /callback, DELETE /connection | Status, authorization URL, browser return and local removal with remote grant revocation attempt |
| GET /choices | Installation list or repository list with installation and page |
| POST /repositories | Select using installation, remote ID and page |
| GET /repositories/{id} | Project detail, profile history, issues, PRs, reviews, runs, alerts, milestones and 20 tasks per page |
| PATCH /repositories/{id} | Save phase, blocker and monitored |
| DELETE /repositories/{id} | Remove selected local repository and its dependent data |
| POST /repositories/{id}/sync | Recheck access and refresh |
| POST /repositories/{id}/milestones | Save title and done. Supply item UUID as a query parameter to update |
| POST /repositories/{id}/read | Mark project alerts read |
| POST /repositories/{id}/pulls/{number}/review | Inspect the selected open PR |
| POST /repositories/{id}/handoffs | Prepare a goal with an optional collection UUID |
| POST /handoffs/{id}/decision | Submit approve and exact payload digest within 30 minutes |
| POST /handoffs/{id}/report | Save status and report for an approved, unfinished handoff |

## Troubleshooting and removal

- **Connect disabled** — Check the two server settings and restart the API. For a failed return, check the callback, account, expiring token setting and that the originating session remains active.
- **Missing repository** — Check the installation's selected repositories. If the repository changed pages, selection may need to be renewed. Save project notes before removing a selection. Unselecting deletes its local history.
- **429 or failed sync** — Allow 30 seconds between successful syncs. Wait for GitHub's rate window on upstream limits. Automatic failures retry in about an hour. Previously stored data can remain visible to its original NEXUS owner after an upstream access change. Remove it locally if access ends.
- **Disconnect** — Confirm removal to erase local GitHub selections, snapshots, project data, reviews, task history, alerts and tokens. If revocation fails, revoke the grant under GitHub Settings → Applications → Authorized GitHub Apps. The app installation is separate. Remove it in GitHub if no longer needed. Audit identifiers, existing user messages, independently uploaded Knowledge documents, manual portfolio projects and backups have separate lifetimes.
