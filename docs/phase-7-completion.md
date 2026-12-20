# Phase 7 · GATE Preparation Intelligence

Local branch `codex/phase-7-gate-intelligence` extends the Phase 6 work. No merge, publication or deployment. The [implementation roadmap](roadmap/implementation-roadmap.md) leaves further phases for separate approval.

## What changed

Open **GATE Preparation**. The old study log, date controls and manual scores remain accessible. **Set up GATE** creates a private paper and year profile. No real student's paper or exam date was selected. Configure discipline, preparation start, daily hours, weekdays, commitments, targets, confidence, difficulty, revision intervals, study block structure and optional reporting. Return to **Profile** to switch profiles after submitting a running test. The workspace log is shared across the same user's profiles.

| Area | How to use it |
| --- | --- |
| Overview and Syllabus | Review the countdown, streak, upcoming recall, coverage and weak areas. Expand a topic to inspect source, prerequisite, subtopics and attempts. Save progress or rate recall. |
| Planner | Choose a day or week and optionally a subject and topic. Add blocks to the study log and open saved entries to edit, reschedule or complete them. |
| Tutor and Notes | Choose a lesson and level. Ask for a formula, derivation, comparison, another example or an exam trap. Search personal notes, formulas, mistakes, tags and linked resources. |
| Practice, Past papers and Mocks | Filter sets, configure minutes and optional practice hints, choose a source, bookmark or flag items, mark for review and resume an unfinished test. |
| Mistakes and Analytics | Retry unresolved errors, review marked answers, compare accuracy and time, and generate daily or weekly reports. |

The [Assistant handler](architecture/orchestration.md#phase-7-study-requests) prepares plans, explanations, mock summaries and practice proposals. The user explicitly starts a proposed set. The tutor uses local English lessons at four levels and keeps up to 30 turns per profile. The selected language is saved. Translation and open-ended problem solving are unavailable.

## Sources and scope

The versioned v1 study maps summarize selected General Aptitude, Computer Science and Information Technology (CS), and Data Science and Artificial Intelligence (DA) topics from [IIT Guwahati 2026](https://gate2026.iitg.ac.in/exam-papers-and-syllabus.html) and [IIT Madras 2027](https://gate2027.iitm.ac.in/exam_papers_and_syllabus). A topic links to the applicable syllabus PDF. Prerequisites, short labels and resource time estimates are editorial. Percent complete measures mapped topics only. Check the [2027 schedule](https://gate2027.iitm.ac.in/examination_schedule) and your own assignment before entering a date. Other papers need manual subject imports. Other years require a manual outline.

**Past papers** indexes 195 question locations across the [2026 CS1, CS2 and DA master papers and answer keys](https://gate2026.iitg.ac.in/QPs-answer-keys.html). Read the original question, options and figures in the linked paper and record the response in NEXUS. The index preserves year, set, number, page, type, marks and answer or range. Topic tags are partial. Official entries have no assigned difficulty. Five items have separate unofficial explanations. The other items show the key after submission. No question booklet is bundled.

Use **Syllabus → Import personal syllabus** or **Past papers → Import or create questions** for authorized JSON. The UI shows example records. Single records and arrays are accepted by the editor. Limit requests to 64 KiB and at most 100 topics or 65 questions at a time. Manual entries remain unverified. Notes also accept PDF, DOCX and UTF-8 TXT files up to 3 MiB through the existing document parser. The app stores extracted text with the file name and checksum. It does not convert a question PDF into a graded bank or perform OCR.

## Scoring and adaptation

- **Generation** uses 16 local lesson templates across the supported maps. MCQ, MSQ and NAT variants use computed integer answers. Harder variants add arithmetic steps. Concept and assertion MCQs have one Medium item per supported topic per format. The app labels generated items separately. It validates answer types, distinct choices, numeric bounds and normalized statement fingerprints. It cannot establish the truth or remove all ambiguity from user imports. Flag questionable items for review.
- **Full sets** use 65 items, 100 marks and 180 minutes. Generated CS and DA sets allocate 15 marks to aptitude and 85 to paper content, including 13 mathematics marks in CS. The generated mix is limited by available templates. See the [2026 pattern](https://gate2026.iitg.ac.in/question-paper-pattern.html) and [2027 pattern](https://gate2027.iitm.ac.in/question_paper_pattern). For custom practice check the local rules and choose whether to apply the MCQ penalty.
- **Grading** accumulates integer thirds. A correct two-mark answer plus a wrong one-mark MCQ gives 5/3, displayed as 1.67. MSQ needs the entire correct set in any order. NAT uses inclusive decimal ranges. Incorrect MSQ and NAT answers and skipped questions earn zero. Accuracy uses attempted items. Average seconds includes skipped items. Time away counts against the current question until the server deadline. Only acknowledged saves survive an interruption. Results are practice marks without official score or rank prediction.
- **Recommendations** combine reported confidence, difficulty, strengths and weaknesses with actual attempts. Signals include accuracy below 60%, repeated errors in the latest six attempts, averages above three minutes, due reviews, strong runs and recent improvement. A missed recall restarts the interval sequence. Successful recall advances it. The scheduler and shared study entries handle reminders. Available minutes exclude existing study blocks and manually unavailable days. The plan suggests up to ten blocks per day. Calendar conflicts still need review.
- **Reporting** uses the workspace timezone and shared study minutes with profile-specific results. Scheduled runs need a running API. The worker polls every minute. Daily and weekly reports update the existing report for the same date and profile. Generation and deadline handling were exercised locally. Continuous unattended operation and missed-run recovery have not been verified.

## Integration and data

The optional Google connection uses the [Phase 5 permissions and review flow](google-setup.md). The GATE panel reads up to 12 recent matching cached messages from the last 30 days. Extracted date strings are unverified mentions. They never set the exam date. The Calendar form prepares a proposal for separate owner review. Tests used simulated or disconnected Google flows. No live mailbox or calendar operation was performed.

[Migration 0006](../backend/migrations/versions/0006_gate_preparation.py) adds `gate_profiles`, `gate_sessions` and `gate_materials` with forced owner policies and owner-matched references. The existing study entries, reports, registry, approvals and audit events remain shared infrastructure. The [security model](security/security-model.md#gate-data) describes encryption and retention. The overview computes aggregates from history in memory. Large archives need pagination and load testing.

| Path | Responsibility |
| --- | --- |
| [backend/app/gate](../backend/app/gate) | Contracts, catalog, official key index, lessons, grading, analysis, API and scheduler |
| [backend/tests/test_gate.py](../backend/tests/test_gate.py) | Grading, imports, isolation, expiry, planning, mail, routing and reports |
| [frontend/app/center/gate](../frontend/app/center/gate) | Profile, learning, practice and analysis views |
| [frontend/tests/gate.spec.ts](../frontend/tests/gate.spec.ts) | Browser workflow on desktop and phone |

## Local verification

| Local check | Result |
| --- | --- |
| PostgreSQL 19 and Alembic | `0006 (head)`, no pending schema changes. The suite checks 24 forced row-level policies. |
| Ruff and mypy | Lint and format checks passed. Type checking passed for 57 files. |
| Backend | 103 passed, including 14 GATE cases. One Starlette TestClient deprecation warning concerns httpx. |
| Next.js | ESLint, TypeScript and production build passed. |
| Playwright using installed Chrome | 10 desktop and 10 phone tests passed. The GATE workflow covers setup, subject selection, a tutor request, recall, reload with a saved response and review flag, submission with one skipped item and report creation. |
| Compose | Configuration validation passed. No container deployment or GitHub Actions run for this branch. |

Tests cover full-set totals, all 195 indexed key values through the grader, synthetic marking cases, stale updates, late answers, reminder edits, owner isolation and duplicate imports. These checks do not independently prove every official key transcription or course explanation. During development the suite caught a duplicate-import conflict. The final reminder test also verifies that a future study session cannot be marked complete. See [verification commands](../README.md#verification).

## Screenshots

These images use a temporary test account and AI-generated practice. They contain no real student results.

![GATE preparation overview](gate-overview.png)

[Desktop exercise](gate-desktop.png) · [Phone exercise](gate-phone.png)

## Run locally

1. Use the Phase 7 checkout. Keep your existing database, root `.env` and `INTEGRATION_KEY`. Back them up before migration. Only fresh installations need `python scripts/init_env.py`.
2. From the repository root run `docker compose up --build` with Docker running and the native services stopped. Compose starts PostgreSQL and applies migrations. For native development follow the [API and frontend commands](../README.md#native-development) and [migration guide](setup/local-development.md#phase-7-upgrade).
3. Open [NEXUS](http://127.0.0.1:3001), sign in, choose **GATE Preparation → Set up GATE** and save your profile. Check the actual syllabus and date for your paper. Google, paid hosting and model keys are optional.
