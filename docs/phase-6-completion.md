# Phase 6 · Career Intelligence

**Local verification completed on 16 December 2026.** The feature branch `codex/phase-6-career-intelligence` extends Phase 5 at `850f2c2`. No hosted deployment, push, pull request or GitHub Actions run was performed for Phase 6.

[Run locally](#run-locally) · [Architecture and API](architecture/system-design.md#phase-6-career-intelligence) · [Privacy](security/security-model.md#career-data) · [Roadmap](roadmap/implementation-roadmap.md)

## What works

- **Profile and resumes.** Edit target roles, seniority, geography, employment types and interests. Store up to 15 versions. Review text alongside source line numbers and correct the summary, demonstrated skills, education, internships, experience, projects, certifications and achievements. Enter years manually. The latest confirmed version drives comparisons. Before confirmation, only self-reported workspace skills count as skill evidence.
- **Discovery.** Add permitted company boards or keep entering URLs manually. Search, filter, sort, save and shortlist. Each board check compares provider IDs, normalized URLs and content hashes. First discovery, publication and retrieval remain separate. Changed descriptions, removals and reappearances produce timeline entries. Board removal establishes only that the listing disappeared from the feed.
- **Matching and planning.** Expand a role to see weighted evidence, confidence gaps, deadline, source and ranking reasons. Assistant can compare recent roles, identify thin sections and prepare practice questions. Application kits offer a text resume draft with reordered project evidence, a summary, alignment advice, cover letter, editable recruiter draft, checklist and three-day study plan. Verify each claim before use.
- **Company evidence.** The detail page links to the original posting and board and extracts relevant passages about the employer, products, technologies, working environment, hiring process and announcements. Research Library entries are separate user-supplied sources with dates when available. A listing date does not date an announcement. There is no independent company news crawler, employer identity verification or guarantee of recent coverage.
- **Pipeline and practice.** All eleven requested stages plus earlier Saved, Interview and Offer values are supported. The tracker records dates, resume version, recruiter, notes and history. Mock interviews use original prompts, examples, follow-ups and linked resources. Coaching checks concept coverage, selected misconceptions, clarity, structure, practical reasoning and communication. It cannot certify technical correctness or predict real interview questions.
- **Analytics and reports.** See match distribution, required gaps, application months, stages, interview or offer conversion and upcoming dates. Daily and rolling seven-day reports include source links, first-seen dates, known publication dates, top roles, reminders, hiring companies, skill observations and counts by mail category. Trends compare first sightings against the preceding equal period. Reports include a snapshot of board coverage. An unchecked or failed source can leave older listings in the totals. Interpret counts as observations in your tracker. A new board can create a spike.

## Real source checks

A separate live check used a synthetic account and a temporary migrated PostgreSQL schema. The API fetched both public boards, built a preparation kit for one job from each, saved two shortlists and returned a weekly report citing all 66 listings. The temporary schema was removed. No personal resume, application or message was sent.

| Provider and public board | Unique URLs imported | Explicit publication dates |
| --- | ---: | ---: |
| [Greenhouse Job Board API](https://developers.greenhouse.io/job-board.html) · [HackerRank](https://job-boards.greenhouse.io/hackerrank) | 29 | 29 |
| [Lever Postings API](https://github.com/lever/postings-api) · [Drivetrain](https://jobs.lever.co/drivetrain) | 37 | 0 |

Only an explicit publication field qualifies for freshness. Lever creation times and Greenhouse edits do not qualify. These counts are a dated observation. A public listing does not prove eligibility or continued availability. Only the two listed API families are integrated. No LinkedIn, Indeed, Ashby, Wellfound or authenticated scraping is enabled.

Each owner can configure up to five boards. The adapter caps a successful import at 500 roles per board and limits each response to 8 MB. Work mode, salary, deadline, skills, degree and experience extraction depends on the source structure and wording. General mentions are separated from detected requirements. Unusual headings, multiple locations and compensation formats can be missed. Check the original posting.

## How matching works

The [rubric](../backend/app/career/matching.py) sums eight factors and rounds the total to an integer. Skill and project coverage use fractions of detected terms. Other factors score compatibility where evidence exists. Unknown factors receive half credit. Learning interests influence ranking only. The four bands are Strong at 80 or higher, Possible at 60–79, Stretch at 40–59 and Poor below 40. No band disqualifies anyone.

**Synthetic test example** from [the scoring test](../backend/tests/test_career.py). A candidate lists Python and a Python service project. The fixture is a junior backend role in India, remote, open to freshers, requiring Python and SQL and preferring Docker. No real vacancy is represented.

| Factor | Maximum | Points | Explanation |
| --- | ---: | ---: | --- |
| Required skills | 35 | 17.5 | Python matched, SQL missing |
| Preferred skills | 10 | 0 | Docker missing |
| Projects | 10 | 3.33 | One of three relevant skill terms appears |
| Experience | 12 | 12 | Fresher eligible |
| Education | 8 | 4 | Unknown |
| Location | 10 | 10 | India remote preference |
| Employment | 5 | 2.5 | Unknown |
| Seniority | 10 | 10 | Junior role |
| **Total** | **100** | **59.33** | **59/100 · Stretch** |

Review SQL requirements before applying. Present only the actual Python work. Docker is a learning target unless demonstrated. The screenshots below use a different test profile that includes SQL.

Recommendation order uses 65% of the rounded compatibility score, plus up to 7 points each for level and role, 5 each for publication within seven days and location, 3 each for learning potential and a near deadline, and 5 for a supported board source. The source bonus is a provenance signal. It does not establish employer credibility. Inactive listings sort behind open ones.

## Gmail, approvals and scheduling

Career reads the owner's existing Phase 5 Inbox cache. It recognizes recruiter, job, assessment, interview, offer, confirmation, rejection and follow-up categories. Deduplicated company matches are suggestions. Verify the role and sender. Mail never advances the tracker. A recruiter email goes through the existing exact-recipient, subject and body review flow. No application submission endpoint exists.

Automated Gmail checks used synthetic messages and simulated Google responses. Live OAuth, Gmail delivery and calendar writes were not exercised. [Google configuration and verification](google-setup.md) remain optional and account-specific.

Scheduled discovery is paused initially. The default run time is 10:30 Asia/Kolkata. When enabled, the local API polls once per minute. Owner locks prevent duplicate processing. Failed boards can retry twice, after 15 and 30 minutes. A same-day retry refreshes that day's reports. Discovery shows per-board counts and errors, the last check and the next run. Automated tests forced due times, held a competing lock, simulated a provider failure, recovered and paused the schedule. They also verified that a manual refresh completes an overdue report once, preference edits retain pending retries, and a delayed retry checks all sources once the next daily run is due. Continuous unattended operation and machine sleep were not tested. Reminders appear inside Career. No external reminder is sent.

## Changes and security

| Location | Responsibility |
| --- | --- |
| [Backend Career module](../backend/app/career/) | Contracts, authenticated routes, parsing, source adapters, discovery, matching, reports, practice and kits |
| [Migration 0005](../backend/migrations/versions/0005_career_intelligence.py) | Extends opportunities and adds career_states, resumes and career_events with forced owner policies, unique constraints, indexes and an owner-matched event foreign key |
| [Orchestration](../backend/app/orchestration/) and [Google](../backend/app/google/) | Read-only tools, shared scoring, mail categories and lifespan worker |
| [Career UI](../frontend/app/center/career/) | Eight views, private version review and Settings |
| [Backend tests](../backend/tests/test_career.py) and [browser flow](../frontend/tests/career.spec.ts) | Deterministic fixtures and regression coverage |

No new runtime dependency, provider key or separate service is required. The existing encryption key protects resume content, corrected fields, settings, reports, application tracking and event details. The database still exposes metadata and original opportunity fields including notes to trusted administrators. Keep the key separate from backups. Original file downloads leave the app's storage boundary.

The 3 MiB resume parser uses bounded child processes, structural checks and selectable text. It has no OCR, antivirus or hardened process sandbox. Only use trusted documents on a trusted local machine. Input text cannot grant tool permissions. Large histories still load as personal-workspace snapshots and have not been load tested. See [retention and security details](security/security-model.md#career-data).

## Verification results

| Check | Observed result |
| --- | --- |
| Alembic current and check | `0005 (head)`, no pending schema changes |
| Isolated migrations and database tests | Upgrade, downgrade to base, re-upgrade, schema comparison and forced policy count of 21 passed |
| Ruff lint and format | Passed, 53 files formatted |
| mypy | Passed, 47 source files |
| pytest | 89 passed, one Starlette TestClient deprecation warning about httpx |
| Resume fixtures | Selectable PDF, DOCX and UTF-8 TXT passed, including corrections, encrypted storage checks and owner isolation. Invalid files, oversized input and a macro-bearing archive were rejected |
| ESLint, TypeScript and Next.js production build | Passed |
| Playwright using local Chrome | 9 desktop and 9 phone tests passed, including previous-phase flows |
| Docker Compose | Configuration validation passed. The app was tested natively, without a container build |
| Live public feeds | 66 unique listings in a separate temporary schema |

## Screenshots

Both images use isolated test data. A new account starts empty.

![Desktop matching with score breakdown](career-desktop.png)

<img src="career-phone.png" width="375" alt="Phone matching and shortlisted job in a synthetic account">

## Run locally

Use this feature branch. Preserve any existing root `.env` and encryption key. For a **fresh checkout only**, run `python scripts/init_env.py`. With Docker Compose available, run `docker compose up --build` from the repository root. Open [NEXUS](http://127.0.0.1:3001) and sign in or register.

For native development use [the API and Next.js commands](../README.md#native-development) with Python 3.13, Node.js 24 and PostgreSQL. From `backend/` run `alembic upgrade head` before starting the API. Follow [Phase 6 setup](setup/local-development.md#phase-6-upgrade) to configure boards, confirm a resume and optionally enable scheduling. Run [local verification](../README.md#verification) with the development servers stopped.

Phase 7 and deployment remain outside this delivery.
