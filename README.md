<a name="nexus-ai"></a>
<h1 align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/nexus-header-still.png">
    <img src="docs/nexus-header.svg" width="100%" alt="NEXUS AI — Personal intelligence for exams, research, careers and code.">
  </picture>
</h1>

<p align="center">
  <strong>One workspace for study, research, job applications and code.</strong><br>
  Next.js · FastAPI · PostgreSQL · No model key required for local search
</p>
<p align="center">
  <a href="https://nexus-ai-manikant.vercel.app/login"><strong>Open NEXUS</strong></a> &nbsp; ✦ &nbsp;
  <a href="https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence/releases/tag/v0.13.0-beta.1">Android beta</a> &nbsp; ✦ &nbsp;
  <a href="#quick-start">Run locally</a> &nbsp; ✦ &nbsp;
  <a href="https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence/actions/workflows/checks.yml">Build checks</a>
</p>

## What is NEXUS AI?

NEXUS brings a study calendar, a searchable library and a job tracker into one private dashboard. Choose an exam, turn its topics into a revision plan and look up the page in your notes that explains a missed question. On the same dashboard, check an interview deadline or review a GitHub build.

**New to NEXUS?** [Start a seven-day trial](https://nexus-ai-manikant.vercel.app/login) with an email address and password. No card is required. The [Android companion](docs/mobile-release.md) opens the web workspace in your browser.

| What's new | Try it |
| --- | --- |
| [Exam Hub · #16](https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence/pull/16) | Choose from **580 study tracks** or add a private syllabus for your school, university or professional exam. |
| [Remembered sign-in · #17](https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence/pull/17) | Reopen NEXUS in the same browser profile for up to **30 days**. Sign out at any time to end that session. |

**Explore** &nbsp; [Exam Hub](#exam-hub) · [Sign in](#sign-in-with-a-linked-account) · [Command center](#inside-the-command-center) · [Workflows](#workflows) · [Assistant](#ask-nexus)

**Specialists** &nbsp; [GATE](#gate-preparation) · [RBI](#rbi-intelligence) · [Career](#career-intelligence) · [Knowledge](#knowledge-intelligence) · [Developer](#developer-intelligence) · [Google tools](#gmail-and-google-calendar)

**Build** &nbsp; [Setup](#quick-start) · [API](#local-api) · [Verification](#verification) · [Architecture](docs/architecture/system-design.md) · [Security](docs/security/security-model.md) · [Roadmap](#agent-roadmap)

## Exam Hub

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/nexus-exam-still.png">
  <img src="docs/nexus-exam.svg" width="100%" alt="Study across borders">
</picture>

![Exam Hub showing national entrance and civil service tracks](docs/exam-hub-desktop.png)

[Phone layout](docs/exam-hub-phone.png) · [JEE Advanced roadmap](docs/practice/roadmap.png) · [Planning guide](docs/exam-hub.md)

After signing in, open [Exam Hub](https://nexus-ai-manikant.vercel.app/#exams) from the dashboard. Choose **India**, **International** or **Europe**, then filter by country, institution, stage or field. There are 427 India-specific tracks, 153 international and shared tracks, and 468 regional planning templates across India's 28 states and 8 union territories.

### From syllabus to practice

For local practice, run the [database upgrade](docs/setup/local-development.md#exam-practice-upgrade) and start both services to use the practice tools locally.

**My learning profile** · Open the profile menu to see your email, contact number, membership, confirmed premium payment count, weekly study chart and course progress. Use the arrows to compare weeks. Update your password in the same section. Your optional contact number is independent of your login methods.

**Changing courses** · Under **Exam Hub → My plans**, choose **Edit curriculum** to revise topics, dates, duration or daily study time. Choose **Change course** to switch from CGPSC to UPSC or another exam. Review the affected sessions before confirming. Completed sessions, recorded scores and booked practice tests stay with their original exam.

**Finding a syllabus** · All 580 named tracks have a starting link. Search for **Konkur** or **کنکور** to find the 1406 textbook list and edition guidance. For a PSU route, choose your paper from the GATE 2027 syllabus directory and check recruitment eligibility separately. The [January 2027 source review](docs/exam-hub.md#syllabus-source-review) explains which links lead to syllabi, exam guides or directories and where you need to select a subject, post or intake.

1. Pick an exam. In **Syllabus**, compare the suggested units with the current notice. Choose topics in the order you want to study them.
2. Open **Roadmap** to split each day between recall, practice and corrections. Adjust the plan and save it to your private calendar.
3. In **Practice**, take a timed sample, download a PDF with or without solutions, or build questions from your own notes. Choose **Schedule test** to save a paper and review your results later.

| Try a six-question paper with answers | What to practise |
| --- | --- |
| [JEE Main](docs/practice/jee-main.pdf) | Single answers and numerical entries in physics, chemistry and maths |
| [JEE Advanced](docs/practice/jee-advanced.pdf) | Multiple correct options and numerical problems |
| [NEET UG](docs/practice/neet-ug.pdf) | Single-answer questions across physics, chemistry and biology |
| [IBPS PO](docs/practice/ibps-po.pdf) | Data, reasoning, English, banking, short comprehension and an essay |

![IBPS PO practice with study material and a six-question sample](docs/practice/studio.png)

Each named track has a six-question practice paper. Open **Practice → Preview questions** and reveal the worked solutions one at a time. Use **PDF with answers** to keep a copy. Question patterns can recur across related exams, and broad selections illustrate a possible subject mix. For the official syllabus, check the linked authority, year and paper. When no current source is established, the app flags the editable outline for verification. [See how uploads, scoring and scheduling work](docs/exam-hub.md#practice-papers).

### Build a week of revision

Try **International → United States → SAT**. Select a few topics, such as linear equations and reading comprehension. Save a copy in **My syllabi**, then choose a seven-day plan. Five days cover study and recall. Day six is for timed practice and day seven is for correcting mistakes.

Record four correct answers out of ten and **My plans** shows 40% accuracy and flags that topic for review. A second plan for the same exam on overlapping dates is blocked. These sessions stay in the NEXUS calendar. They never create external events.

### International exams

![Explore international study tracks by destination and institution](docs/exam-world-desktop.png)

[Mobile syllabus preview](docs/exam-syllabus-phone.png) · [Syllabus sources](docs/exam-hub.md#international-study-and-personal-syllabi)

Choose among 250 country and territory options and use **Remember country** to keep a default for your account. Explore Gaokao, SAT, UCAT, TOLC-I, Abitur, EPSO reasoning, ENEM and other routes. The 67 Europe-specific tracks are included in the international total. Open a track to read its syllabus summary or suggested outline, select topics and preview a study plan. If the institution is missing, add its exam and keep your topic list under **My syllabi**. Shared tests appear across destinations. Confirm local availability independently.

### India

| Preparing for | Try searching |
| --- | --- |
| School, admissions or scholarships | Class 6 through 12, CBSE, ICSE, ISC, NIOS, state boards, JNVST, AISSEE, NMMS, Olympiads |
| Undergraduate and postgraduate admissions | CUET UG or PG, JEE Main or Advanced, NEET UG or PG, AIIMS, INI CET, CLAT, CAT, JAM, GATE |
| University and research | Semester exams, UGC NET, CSIR NET, PhD entrance, coursework, viva |
| Government, banking and teaching | UPSC Civil Services, state PCS, SSC, railways, NDA, IBPS, SBI, RBI, JAIIB, CAIIB, CTET |
| Law and judiciary | CLAT, AILET, AIBE, Delhi Judicial Service, UP PCS J and state civil judge preparation |
| Public sector | 30 GATE 2027 papers plus a legacy textile entry, historical employer routes and standalone PSU role preparation |
| Other qualifications | CA, CS, CMA, NISM, actuarial exams, vocational trades, languages or a custom exam |

1. Search for a track or filter by stage, field and region. Use **Custom exam** for any missing school, paper or institution. You can enter names and topics in your own language.
2. Adjust suggested topics to your current syllabus. Pick 3, 7, 10 or 14 days, inspect the schedule and save it to the private NEXUS calendar. Repeat with a later date for another study block.
3. Open **My plans** to log minutes and practice scores. Sessions below 60% appear for review. The dedicated GATE and RBI workspaces retain their own practice tools.

The [catalogue and coverage notes](docs/exam-hub.md) distinguish suggested study tracks from official exams. There is no automatic registration, official date feed or universal question bank.

## Sign in with a linked account

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/nexus-signin-still.png">
  <img src="docs/nexus-signin.svg" width="100%" alt="Return to your workspace">
</picture>

1. Sign in by email. Open **Settings → Sign-in methods** and confirm your current password.
2. Choose a provider you control and finish linking it on the provider’s page. An **Unlink** option confirms that the link was saved.
3. On your next visit, use the corresponding icon on the [sign-in page](https://nexus-ai-manikant.vercel.app/login). If sign-in fails, return by email and check the link in Settings.

| Method | What it does |
| --- | --- |
| Google | Signs in with a linked Google identity. Gmail and Calendar require separate permission. |
| GitHub | Signs in with a linked GitHub identity. Repository access uses the separate [GitHub App](docs/github-setup.md). |
| Phone via Telegram | Verifies a phone number through Telegram. NEXUS saves fingerprints of the phone number and identity. |

**On a personal device**, leave **Stay signed in for 30 days** checked. Closing the browser preserves the session. Opening the login page again resumes the workspace in the same browser profile. Sessions created before this update keep their original expiry. Sign in again to use the new option.

**On a shared device**, uncheck the box for a 30-minute session, renewable up to eight hours. Always sign out when finished. Anyone using a remembered browser profile can open the workspace. Clearing site cookies, changing browser profiles or ending private browsing can require another sign-in.

The [seven-day trial](docs/membership.md) still ends after 168 hours. The billing page displays preview prices. **Razorpay checkout, Meta and LinkedIn are disabled** on the hosted demo.

The login icons are bundled locally through [React Icons](https://react-icons.github.io/react-icons/) using [Font Awesome 6](https://fontawesome.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and [Icons8 Flat Color Icons](https://github.com/icons8/flat-color-icons) (MIT).

## Your first day in NEXUS

**Start on Overview.** See what needs attention today, add a task with a deadline, or check how much study time you logged this week. Use **Ctrl K** or **⌘ K** to find a page or reopen a record. The briefing summarizes your own records using the date in your profile time zone.

![Overview with worker health, workflows, approvals, indexed passages, projects and study activity](docs/system-desktop.png)

*Screenshots use an isolated browser test account with example tasks and study sessions. A new account starts empty.*

### Check the system

Open **Overview → System health** to see which workers have checked in, what runs next, and whether a connection or resource limit needs attention. Follow the cards to review an approval, read the latest workflow report, inspect indexed files or update project progress. [Phone preview](docs/system-phone.png)

In **Settings**, save the specialists that Assistant and workflows may use. Disabling one leaves its own workspace and sync schedule available. Disconnect an integration separately to remove its access. Optional model routing requires both permission and a per-request choice. **Usage and limits** shows recorded activity, with warnings on Overview at 80% of the document or model allowance. For schedules and in-app notifications, open **Workflows**.

## Workflows

**What should I focus on today?** Open **Workflows → Morning intelligence briefing**, check the 07:00 Asia/Kolkata schedule, then **Save draft → Activate → Run now**. Review the saved report under **Runs**. The briefing draws on connected mail and calendar summaries, financial evidence, saved research and unreported roles. It flags missing sources.

![Nine opt-in workflows and monitoring controls on a new test account](docs/workflows-library-desktop.png)

Build your own routine with up to twelve steps. Run independent checks together, wait for evidence before continuing, or require a decision in **Approvals**. A server process handles schedules while your browser is closed. Keep the API or dedicated worker and PostgreSQL running. All templates start inactive.

[Phone preview](docs/workflows-library-phone.png) · [Visual builder](docs/workflows-builder-desktop.png) · [Operator and API guide](docs/workflows.md) · [Phase 11 upgrade](docs/setup/local-development.md#phase-11-upgrade) · [Verification report](docs/phase-11-completion.md)

## Developer Intelligence

**What should I fix before the next release?** Connect a read-only GitHub App, select a repository and choose **Sync now**. Open **Actions** to check recent failures, **Reviews** to inspect a pull request, or **Project** to record a blocker and your next milestone. The existing portfolio and coding tasks work offline.

![Developer Intelligence with a simulated account, sample repository and illustrative failed check](docs/developer-desktop.png)

*The screenshot uses generated GitHub responses. Live account authorization and delivery still need verification.*

**Ask Assistant** to review your GitHub projects alongside uploaded notes. Under **Codex**, prepare a task from the current snapshot, earlier analysis and an optional Knowledge collection. Check the exact text and approve it before copying. NEXUS cannot start Codex sessions or write to GitHub.

[Phone preview](docs/developer-phone.png) · [GitHub App setup](docs/github-setup.md) · [Upgrade from Phase 9](docs/setup/local-development.md#phase-10-upgrade) · [Phase 10 results](docs/phase-10-completion.md)

## Knowledge Intelligence

**Which page explains a covering index?** Upload a lecture PDF once, ask your question and open **View source**. The reader highlights the supporting passage, with the page and section when available. Your existing **Research Library** still supports one-off, temporary PDF searches.

![Cited evidence from a two-page test PDF in Knowledge Intelligence](docs/knowledge-desktop.png)

1. **Collect** — Create a collection such as GATE Preparation, Interview Notes or RBI Grade B. Add a PDF, Office file, CSV, Markdown, text, HTML or a scan. Each file can belong to one collection.
2. **Ask** — Filter by date, format, page or section. Select individual files to compare. NEXUS returns passages from your indexed material and says when no suitable evidence was found.
3. **Verify** — Inspect the highlighted text and version. Check OCR against the original file before relying on names, dates or figures.
4. **Maintain** — Move files, replace content, retry failed indexing or delete a document and its passages. Replacing a file retires its old content immediately.
5. **Use Assistant** — Try “Explain database indexing from my uploaded GATE notes.” The Research tool retrieves private passages alongside relevant specialist results. Uploaded text stays local.

The default encoder uses a small built-in vocabulary and hashed features. Optional local MiniLM embeddings support broader semantic similarity. Answers are extractive and no paid API is needed.

[Phone layout](docs/knowledge-phone.png) · [Upgrade from Phase 8](docs/setup/local-development.md#phase-9-upgrade) · [Retrieval guide and troubleshooting](docs/knowledge.md) · [Phase 9 report](docs/phase-9-completion.md)

## RBI Intelligence

**What changed between two monetary policy decisions?** Open **RBI Intelligence → Load reviewed publications** to explore a dated selection of official releases. In **Monetary policy**, expand **Values and dates** under Repo to compare decisions, then read each resolution for the committee’s explanation. The charts distinguish decisions, monthly observations and annual forecasts.

![RBI Intelligence with saved publications and comparable indicators](docs/rbi-desktop.png)

1. **Choose your sources.** Check individual public feeds or opt into intervals in **Sources**. See the last attempt and last success separately. RBI automated access was blocked during verification. Use original publications or dated imports when a feed is unavailable.
2. **Check the evidence.** Search banking, fintech, economic and international publications in **Library**. Follow the original links, compare versions and check publication, effective and compliance dates separately.
3. **Ask the Assistant.** Try “Compare India’s GDP growth with major economies.” Answers use your saved evidence. A recent retrieval alone cannot establish the latest policy position.
4. **Practise for Grade B.** Select General 2026 in **Sources** for the checked syllabus outline. Start a question set, write a précis or review missed questions. Exercises are generated locally. Writing feedback is a revision aid.
5. **Save a briefing.** Choose a question, topic and date in **Briefings**. Try a daily report through 4 December 2026 after loading the reviewed material. Scheduled reports use the profile timezone and stay in the workspace.

[Phone layout](docs/rbi-phone.png) · [Upgrade from Phase 7](docs/setup/local-development.md#phase-8-upgrade) · [Sources and limitations](docs/financial-sources.md) · [Phase 8 verification](docs/phase-8-completion.md)

## GATE Preparation

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/gate-cycle-still.png">
  <img src="docs/gate-cycle.svg" width="100%" alt="GATE study cycle — Plan, learn, practice and review">
</picture>

**What should I revise today?** Open **GATE Preparation → Set up GATE**. Choose your paper, year, study days and available hours. Your original study log stays available even without an exam profile.

![A timed GATE practice set with a saved answer and a review flag](docs/gate-desktop.png)

1. **Plan your week.** Rate topic confidence and difficulty in **Syllabus**. In **Planner**, filter by subject or topic, then add individual blocks to your study log. A Calendar proposal always needs your approval.
2. **Work through a concept.** Choose a lesson in **Tutor**, request an example and ask for a shorter recap. Save your own formulas, mistakes and authorized documents under **Notes**.
3. **Choose a question source.** Practice locally generated problems or open a question in its original [2026 master paper](https://gate2026.iitg.ac.in/QPs-answer-keys.html). The index covers CS1, CS2 and DA. Imported questions keep their own provenance.
4. **Test and review.** Leave and resume a timed set while its clock continues. Review skipped items, retry errors, rate recall and inspect results under **Analytics**. Ask the Assistant “Test me on the topics I got wrong yesterday” to prepare a retry.

The built-in maps summarize selected concepts from the [2026](https://gate2026.iitg.ac.in/exam-papers-and-syllabus.html) and [2027](https://gate2027.iitm.ac.in/exam_papers_and_syllabus) General Aptitude, CS and DA syllabi. Other papers need manual additions. The English tutor and generated exercises use a limited set of local templates. Marks describe your attempt only.

[Phone layout](docs/gate-phone.png) · [Upgrade from Phase 6](docs/setup/local-development.md#phase-7-upgrade) · [Coverage, scoring and verification](docs/phase-7-completion.md)

## Career Intelligence

**Which jobs are worth your time today?** Open **Career Intelligence → Matching**, expand a role and compare the evidence behind each point. A missing preferred skill can be a useful study topic. The score never prevents you from applying.

![Expanded match with its scoring rubric in an isolated test account](docs/career-desktop.png)

*The screenshot shows a synthetic candidate and role. No example jobs are seeded into your workspace.*

1. **Confirm a resume.** Upload a trusted PDF, DOCX or UTF-8 TXT file in **Resumes**. Check the source lines, correct the extracted sections and confirm a version. Learning interests stay separate from demonstrated skills.
2. **Choose sources.** In **Settings → Career preferences**, add an employer and its public Greenhouse or Lever board slug. Return to **Discovery → Check boards**. Compare first discovery with publication, review the original link and shortlist a role. You can also save an opportunity manually.
3. **Prepare and track.** Expand the role for company evidence, a downloadable resume draft, a cover letter and a recruiter draft. Check every claim. Submit applications yourself. Gmail sends require a separate exact-message approval.
4. **Practice and review.** Try an interview question, inspect the feedback and record follow-ups. Generate a report on demand, or enable scheduled checks while the API is running. Reports cover your sources only. Check the board status on each report before interpreting a low count.

[Phone layout](docs/career-phone.png) · [Setup and verified boards](docs/setup/local-development.md#phase-6-upgrade) · [Scoring example, tests and limitations](docs/phase-6-completion.md)

## Gmail and Google Calendar

**Optional and disconnected by default.** [Configure a Google test account](docs/google-setup.md), then open **Settings → Google workspace → Connect Google** and select **Sync now**. Start with read-only permissions. This checkout has been tested with simulated Google responses. Live consent and API behavior still need an authorized test account.

| Ask the Assistant | What happens after sync |
| --- | --- |
| “Summarize my important emails from today.” | See short excerpts from cached mail, sender evidence and the sync time. |
| “Find interview invitations in my emails and prepare a preparation plan.” | Email identifies invitations, Career suggests preparation and Productivity checks the primary calendar for free blocks. |
| “Create a study event for tomorrow at 7 AM.” | Review an editable one-hour suggestion. Only the separate approval screen can create the event. |

Choose the briefing time and study window in Settings. Overview shows important unread mail, likely outstanding career responses, interviews and conflicts. The default time zone is Asia/Kolkata. Automatic sync is opt-in and requires the local API to be running.

**Before sending**, verify the recipient, subject and entire message. A local draft never creates a Gmail draft. Sending mail and adding events each require an additional permission and a ten-minute review of the exact action. See [Google permissions](docs/google-setup.md#configure-google-cloud) and [data retention](docs/security/security-model.md#google-data).

[Desktop setup](docs/google-setup-desktop.png) · [Phone setup](docs/google-setup-phone.png) · [Phase 5 verification report](docs/phase-5-completion.md)

## Ask NEXUS

Open **Assistant** after signing in. Start with **“Plan GATE revision and tomorrow’s priorities.”** NEXUS runs the study and task checks in parallel, then shows the plan, selected agents, status and sources. Follow up with **“What about today?”** to change the date. The default setup works locally without a model key.

![Assistant showing a study and priorities plan in a test account](docs/assistant.png)

For a dependent workflow, ask **“Find suitable jobs and prepare an application strategy.”** NEXUS filters recent saved and synced roles, compares your reviewed resume or Settings skills, looks for company references in your library and suggests next steps. Empty or disconnected sources are identified in the answer.

**“Review completed tasks”** creates an expiring proposal when there are completed tasks. Only the signed-in owner can approve or reject the exact deletion in Approvals. Chat cannot approve itself or execute external writes.

[Orchestrator guide and architecture diagram](docs/architecture/orchestration.md) · [Provider configuration](docs/architecture/orchestration.md#optional-provider-configuration)

### Inside the command center

[Phase 4 delivery report](docs/phase-4-completion.md) · [Phase 3 report](docs/phase-3-completion.md) · [Database upgrade](docs/setup/local-development.md#phase-11-upgrade)

| Page | What you can do today |
| --- | --- |
| Overview | Review priorities, study totals, pending approvals, enabled capabilities, recent activity and any saved reports. |
| Assistant | Route instructions, inspect plans and evidence, cancel active runs and reopen private conversations. |
| Tasks | Add, edit, categorize, complete and delete private tasks. Send a batch of completed tasks for review. |
| Workflows | Schedule reports, connect specialist steps, review notifications and inspect run and event history. |
| Career Intelligence | Check public boards, review resume versions, compare scores, track interviews and applications, practice answers and inspect reports. |
| GATE Preparation | Build a plan, study concepts, attempt timed papers, review errors and track spaced recall alongside your study log. |
| RBI Intelligence | Monitor selected publishers, compare policy and economic data, save cited briefings and practise Grade B questions. Personal references remain available below the dashboard. |
| Developer Intelligence | Track portfolio progress, technologies, repository links, documentation and coding tasks. |
| Knowledge Intelligence | Index documents, ask scoped questions and inspect versioned evidence. |
| Research Library | Search one local PDF and maintain a separate catalog of references, dates, notes and tags. |
| Inbox | Search synced summaries by sender or subject, filter by category, view text and prepare replies. |
| Calendar | Switch between day and week views of local task deadlines and study sessions. Optionally include primary calendar events, conflicts, study suggestions and creation reviews. |
| Approvals | Review completed-task deletions, email sends and event creation. Approve or reject each action separately. |
| Audit Logs | Filter your account events by action or resource ID and load older entries. |
| Settings | Update your account, theme, skills, daily target, in-app alerts and research excerpt limit. Review connection status and privacy information. |

Direct RBI feed access and free-form model-generated document answers remain outside this release. GitHub activity needs a configured app and explicit repository selection. The [roadmap](docs/roadmap/implementation-roadmap.md) tracks planned work.

<details>
<summary>Explore study tracking, mobile, PDF search and sign-in</summary>

![GATE subject progress, mock results and study history in the test account](docs/study.png)

[Phone dashboard](docs/mobile.png) · [Tablet calendar](docs/calendar.png)

![The NEXUS AI Research Library with a PDF drop area, keyword search and passages panel](docs/research-library.png)

![NEXUS AI login and free trial](docs/sign-in.png)

</details>

## A morning with NEXUS Intelligence

*Illustrative conversation for a future release. The combined briefing, external news feeds, generated exam sets and application submission remain unavailable.*

> **You**
>
> Good morning. What should I focus on today?

**NEXUS**

Good morning! I'd start with **DBMS revision**, then review the **two strongest job matches**.

| Area | Morning briefing |
| --- | --- |
| **Career** | Three new roles match your technical profile. Two are open to freshers. |
| **RBI Grade B** | I've added two financial developments to your current affairs library. |
| **GATE** | Today's topic is database management systems (DBMS). Five practice questions are ready. |
| **Development** | Codex finished running the backend test suite. The results are ready for your review. |

> **You**
>
> Prepare the application for the second job and create an interview preparation kit.

**NEXUS**

I compared your resume with the second role's requirements and drafted the application. Your interview kit includes practice questions and prompts for explaining how your projects demonstrate the skills the role calls for.

**Awaiting your review.** Nothing has been submitted. I'll need your explicit approval before sending the application.

## Try a search

After [starting the app](#quick-start), open **Research Library** and choose a PDF with selectable text. Try a few words you expect to see together.

| Your document | Try searching for | What to check on the source page |
| --- | --- | --- |
| RBI monetary policy report | `inflation outlook` | Which period does the forecast cover? |
| GATE operating systems notes | `deadlock prevention` | Which conditions does the example rule out? |
| A role description saved as a PDF | `Python PostgreSQL` | Are both skills required or is one preferred? |

NEXUS returns up to five excerpts with matched terms and PDF page numbers. A passage containing both words ranks above one containing just one. If neither appears, the results panel says so. [See how ranking works](#how-search-works).

> [!NOTE]
> Search looks for exact words in one file at a time. Run OCR separately for image-only scans. Research Library PDF contents and queries remain temporary. Files uploaded to Knowledge Intelligence persist until replaced or deleted. Career resumes and extracted GATE notes persist until deleted. Use trusted PDFs on a trusted computer and keep the API local.

## Quick start

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/nexus-start-still.png">
  <img src="docs/nexus-start.svg" width="100%" alt="Run NEXUS locally">
</picture>

Use Python 3.13 and Docker Compose. For native development also install Node.js 24 with npm. Start at the repository root. Clone the repository to get the default branch.

```sh
git clone https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence.git
cd NEXUS-AI-Personal-Intelligence
```

For an existing installation, keep the same database and `.env` and follow the [upgrade instructions](docs/setup/local-development.md#phase-12-upgrade). For a fresh installation, generate a local `.env` **once**. The script refuses to replace an existing file. Keep its encryption key private and stable.

```sh
python scripts/init_env.py
docker compose up --build
```

Compose provisions PostgreSQL on a named volume, migrates it, and starts the API and web app. Open [NEXUS AI](http://127.0.0.1:3001), select **New here? Create an account** and register with a 12–128 character password. Use the exact loopback address for the session cookie. Stop with `docker compose down`. Removing the database volume also removes your accounts and tasks.

### Native development

Generate the same `.env` once and start only the database with `docker compose up -d --wait db`. Alternatively, follow the [existing PostgreSQL setup and migration guide](docs/setup/local-development.md). Leave the Compose API and frontend stopped for this path.

**1. Start the API** in a terminal. On Windows PowerShell, run the following.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements-dev.txt
cd backend
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8015 --no-access-log --no-proxy-headers
```

<details>
<summary>macOS or Linux</summary>

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements-dev.txt
cd backend
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8015 --no-access-log --no-proxy-headers
```

</details>

**2. Start the web app** in a second terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

**3. Open [NEXUS AI](http://127.0.0.1:3001)**, sign in, open **Research Library** and choose an unlocked PDF with selectable text. The limits are 5 MiB, 100 pages and one million normalized characters. Enter up to 200 characters of search terms. Use **Remove** to clear the chosen source and results.

Under **Tasks**, mark a task complete and choose **Review completed tasks**. Review the proposed deletion and approve or reject it within ten minutes. Edits invalidate the pending request. The sign-in form selects **Stay signed in for 30 days** by default. Reopen NEXUS in the same browser profile to resume your session. On a shared device, uncheck the option for a 30-minute session (renewable for up to eight hours) and sign out when finished. Settings shows when the session ends. Signing out revokes it. A remembered login does not extend a trial.

## How search works

```mermaid
flowchart LR
    A[Signed-in Next.js interface] --> B[FastAPI session and input validation]
    B --> C[Coordinator allowlist]
    C --> D[PyMuPDF worker]
    D --> E[Rank passages per page]
    E --> F[Cited excerpts]
```

The browser sends the selected file to the local API for each search. The worker normalizes whitespace, reads overlapping 60-word passages and counts distinct matching terms without regard to case. The best passage on each page competes for five result slots. PDF page numbers start at 1 and can differ from printed page labels.

The match count measures word overlap. It cannot establish whether a passage answers a question or whether a claim is true. See the [search contract and target architecture](docs/architecture/system-design.md).

## Agent roadmap

| Agent | Current capability | Still unavailable |
| --- | --- | --- |
| Research | Private collections, hybrid search, cited extracts, OCR and temporary PDF search | Web discovery and generative RAG |
| Career | Greenhouse and Lever discovery, local resume matching, Gmail leads, applications, reports and interview practice | Automatic employer verification and application submission |
| GATE | Exam profiles, local lessons, 2026 paper index, graded mocks, revision and reports | Complete coverage of every paper, unrestricted tutoring and official rank predictions |
| RBI | Dated source checks, version history, policy and indicator charts, alerts, briefings and Grade B practice | Guaranteed live coverage, full-document regulatory review and official marking |
| Developer | Local portfolio, selected GitHub snapshots, review and CI evidence, monitored updates and manual Codex handoffs | Live app verification and broader analysis |
| Email | Optional Gmail summaries, categories, local drafts and approved sends | Attachment processing and mailbox changes |
| Productivity | Priorities, task reviews, calendar availability and approved event creation | Event edits and deletion |

Six agents have local capabilities. Connecting Google enables Email for that account. The optional provider only helps classify unclear requests when the user opts in. Messages, sources and answers persist in the private account, so keep secrets out of chat. See the [security model](docs/security/security-model.md) and [execution limits](docs/architecture/orchestration.md#request-path).

## Deployment checklist

The [web beta](https://nexus-ai-manikant.vercel.app/login) runs on Vercel. The [local setup](#quick-start) works independently. See the [operations guide](docs/operations.md) and [Phase 12 audit](docs/phase-12-audit.md) for hosting limits.

| Area | Current status |
| --- | --- |
| Web and API | Released through [Exam Hub](https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence/actions/runs/52653849874) and [browser sign-in](https://github.com/manikantbindass/NEXUS-AI-Personal-Intelligence/actions/runs/52681613899). Both merged commits passed GitHub Actions. |
| Live trial | An isolated email account saved a syllabus and seven sessions, recorded a score, resumed after a Chrome restart and lost access on sign-out. Live checks covered desktop and phone-sized layouts. |
| Provider sign-in | The demo offers Google, GitHub and Telegram. Each requires a linked account. Check the [provider setup guide](docs/mobile-release.md) when hosting your own instance. |
| Optional connections | Configure [Google access](docs/google-setup.md) and [GitHub access](docs/github-setup.md) separately. Review scopes and test disconnection. Drive, Dots and Codex Cloud are optional. |
| Operator checks | Verify database backups, recovery, worker schedules and access controls for each environment. Keep paid features off until the deployment and merchant setup support them. |

## Student budget

NEXUS runs on local PostgreSQL without a paid model API or hosting plan. Check current limits before provisioning a service.

| Component | Start here | Revisit when |
| --- | --- | --- |
| GitHub and Next.js | Use the existing repository and run the frontend locally. | You need a shared preview. |
| Codex and Dots | Use the access already available on your account. | A specific workflow requires cloud execution. |
| PostgreSQL and pgvector | Evaluate [Supabase](https://supabase.com/) and its free tier if eligible. | Users need saved documents and private search indexes. |
| Workers | The API runs schedules with PostgreSQL. | Use an always-on host when jobs must run while the laptop is offline. |
| Frontend and API hosting | Compare [Vercel](https://vercel.com/) and [Render](https://render.com/) plans for their respective workloads. | Authentication, network controls and recovery tests are ready. |
| AI APIs | Keep model calls off for keyword search. | A retrieval experiment needs a model. Set a usage cap and budget alerts first. |

## Local API

The [workflow API](docs/workflows.md#api) starts at `/v1/workflows` and uses the same session and write header as the rest of the dashboard.

| Endpoint | Contract |
| --- | --- |
| [`GET /health`](http://127.0.0.1:8015/health) | Returns `{"status":"ok"}` when the API is listening. |
| [`GET /ready`](http://127.0.0.1:8015/ready) | Checks database access, schema revision and worker progress. The hosted profile requires seven fresh heartbeats. |
| `POST /v1/auth/{register,login,refresh,logout,password}` | Register or sign in, rotate or revoke a session, or change a password. |
| `POST /v1/auth/trial` | Start an eligible trial. Pass the boolean `remember` with sign-in or registration to request the longer session. API clients that omit it get the shorter window. |
| `GET /v1/auth/identity` | List enabled sign-in methods and check whether the current browser can resume its session. |
| `GET /v1/billing` | Check trial status, access deadlines and checkout availability. |
| `GET / PUT /v1/profile` | Read the signed-in account or update its display name and IANA time zone. |
| `/v1/tasks` and `/v1/tasks/{id}` | List, create, read, patch and delete owned tasks. |
| `/v1/knowledge` | [Collections, indexing, retrieval, previews and deletion](docs/knowledge.md#api) |
| `/v1/rbi` | [Sources, publication history, preferences, exercises and reports](docs/architecture/system-design.md#phase-8-financial-intelligence) |
| `/v1/gate` | [Exam profiles, imports, tutoring, timed attempts, feedback and reports](docs/architecture/system-design.md#phase-7-gate-preparation) |
| `/v1/career` | [Private resume, board, matching, tracking, practice and reporting routes](docs/architecture/system-design.md#phase-6-career-intelligence) |
| `/v1/google` | [Connection, sync, mail, calendar, briefing and approval routes](docs/architecture/system-design.md#phase-5-google-integration) |
| `GET /v1/dashboard` | Read the private workspace, preferences, local date, recent audit events, reports and registry. |
| `POST /v1/dashboard/{section}` | Create a record in `jobs`, `study`, `sources` or `projects`. Use PUT or DELETE at `/{section}/{id}` under the same prefix. |
| `POST /v1/dashboard/tests/material` | Extract selectable study text for review. |
| `POST /v1/dashboard/tests/pdf` | Download an original practice PDF, optionally with an answer key. |
| `POST /v1/dashboard/tests` | Schedule a paper on the private calendar. |
| `GET /v1/dashboard/tests/{id}` | Open a saved paper and any submitted answers. |
| `POST /v1/dashboard/tests/{id}/submit` | Submit once and record the objective score. |
| `POST /v1/dashboard/exam-plans` | Save one to fourteen sessions together. Dates must be unique, ordered and start today or later in the profile time zone. |
| `PUT /v1/dashboard/preferences` | Update preferences, including the two-letter `exam_country` destination. |
| `GET /v1/dashboard/audit?offset=0` | Read up to 50 more events for the signed-in user. |
| `POST /v1/chat/messages` | Queue a validated instruction with an idempotency UUID. |
| `GET /v1/chat/conversations` and `GET /v1/chat/agents` | List private threads and inspect tool availability. |
| `GET /v1/chat/runs/{id}` | Poll status, steps, evidence and results. POST to `/v1/chat/runs/{id}/cancel` to cancel active work. [Full API](docs/architecture/orchestration.md#api) |
| `GET /v1/agents` and `GET /v1/agents/{key}` | Read the shared capability registry. |
| `/v1/approvals` and `/v1/approvals/{id}` | Create and inspect owned cleanup requests. POST to `/{id}/decision` to approve or reject. |
| `POST /v1/research/search` | Send raw PDF bytes with `Content-Type: application/pdf`. Use percent-encoded UTF-8 values for `X-Filename` and `X-Query`. Returns filename, page count, distinct term count and citations. |
| [`GET /openapi.json`](http://127.0.0.1:8015/openapi.json) | Machine-readable request and response schemas. |

Use a cookie-aware client. Every write requires `X-Nexus-Request: 1`. The Google return route requires a separate short-lived browser proof tied to a valid session. See [API examples, configuration and errors](docs/setup/local-development.md).

## Verification

Knowledge Intelligence works with stock PostgreSQL. For database-side cosine similarity, see the [optional pgvector setup and comparison test](docs/knowledge.md#optional-pgvector-setup).

Activate the Python environment first and keep PostgreSQL running with the non-superuser database owner. Stop running development servers before browser tests. Both suites use separate temporary schemas. Each block starts at the repository root.

```sh
cd backend
alembic upgrade head
alembic check
ruff check .
ruff format --check .
mypy app tests
python -m pytest -q
```

```sh
cd frontend
npm ci
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Playwright starts both services, exercises the dashboard at desktop, tablet and phone widths, and searches a generated PDF. Set `BROWSER_CHANNEL=chrome` to use installed Chrome instead. Set `CAPTURE_KNOWLEDGE=1` for knowledge screenshots, `CAPTURE_RBI=1` for RBI screenshots, `CAPTURE_GATE=1` for GATE screenshots, `CAPTURE_CAREER=1` for Career screenshots or `CAPTURE_README=1` to refresh the screenshots with isolated test fixtures. `NEXT_TELEMETRY_DISABLED=1` disables Next.js telemetry.

## Troubleshooting

- **Asked to sign in again** — Check that you reopened the same browser profile and kept site cookies. A remembered session cannot outlast its account deadline.
- **Missing exam** — Choose **Custom exam** and add your institution and topics. Check the current syllabus with the exam authority.
- **Search unavailable** — Check [API health](http://127.0.0.1:8015/health). Confirm the web app runs on port 3001 and the API on 8015. Free occupied ports before restarting.
- **No selectable text** — Try selecting words in a PDF reader. Run OCR separately for image-only pages.
- **No matching passages** — Try the document's exact spelling. A singular and its plural are different tokens.

## Contributing

Read [AGENTS.md](AGENTS.md) before editing. Use a feature branch, include tests and documentation, and open a pull request with check results after approval. Publishing, merging and deploying require separate approval.

<p align="center">
  <a href="#nexus-ai">Back to top ↑</a> &nbsp; · &nbsp;
  <a href="docs/roadmap/implementation-roadmap.md">Implementation roadmap</a> &nbsp; · &nbsp;
  <a href="LICENSE">MIT license</a>
</p>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/nexus-footer-still.png">
  <img src="docs/nexus-footer.svg" width="100%" alt="NEXUS AI — Pick up where you left off.">
</picture>
