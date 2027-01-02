# Exam Hub

In a signed-in workspace, choose **Exam Hub** or open `/#exams`. The interface works with the local stack and needs no model key, new database tables or paid service. Apply [migration 0013](setup/local-development.md#exam-practice-upgrade) before starting the updated API and frontend.

## What the catalogue covers

The [catalogue](../frontend/app/center/exams/catalog.ts) contains 427 India-specific study tracks and 153 international and multi-country tracks. A track can be a specific exam, a stage of a qualification or a broad preparation route such as a semester assessment. Use the stage filter to separate school, undergraduate, postgraduate, doctoral, specialist, professional and recruitment tracks. The state filter narrows results to regional entries. Clear it to see national exams again.

Coverage includes Classes 6–12, secondary and senior secondary boards, scholarships, olympiads, engineering, medicine, agriculture, law, management, teacher eligibility, design, defence, finance, civil services, vocational training, university assessments and research. The catalogue recognises common short names and selected board aliases. It is curated, not a registry of every exam or an indication that applications are open.

For each of India's 36 states and union territories, the planner also offers seven class outlines and six regional templates covering police, local recruitment, judicial services, teacher eligibility, diploma entrance and university entrance. The 468 templates are labelled separately. A school may use another board, and a recruiting authority may cover several territories. Select **Custom exam** to name any other exam and enter your own topics, including in Indian scripts. The interface is in English.

## International study and personal syllabi

Choose a destination in Explore. The selector uses [UN M49 country and area codes](https://unstats.un.org/unsd/methodology/m49/overview/) with separate TW and XK choices. English labels come from the browser. The Europe shortcut also includes Cyprus, Türkiye and EU recruitment. A destination is a study preference, independent of citizenship, residence and account time zone. **Remember country** saves a two-letter default on the account. Selecting a country alone changes only the current view.

The [international catalogue](../frontend/app/center/exams/world.ts) includes national assessments and shared qualifications. The institution filter lists represented authorities and schools. Inclusion does not mean a university requires a particular test. Where a country lacks a named route, choose a school, university, doctoral, academy, public service or professional template and customise it. Shared exams can be studied from any destination. Check the provider for available testing locations.

| Destination | Examples in the catalogue |
| --- | --- |
| China | Gaokao, Kaoyan, Guokao, HSK |
| United States | SAT, ACT, AP, MCAT, LSAT, USMLE |
| Europe | EPSO, UCAT, STEP, Abitur, TOLC-I, French baccalauréat, PAU, Matura |
| Asia and Oceania | EJU, Suneung, HKDSE, UTBK SNBT, GAMSAT, NCEA |
| Latin America and Africa | ENEM, FUVEST, PAES, EXANI-II, UTME, WASSCE, KCSE |
| Shared qualifications | IELTS, GRE, GMAT, CFA, FRM, ACCA, PMP, IB Diploma |

The 67 European tracks are included in the international count. The Europe view also shows shared tracks. Template counts are separate. No catalogue entry guarantees an annual exam, active vacancy, offered place or country-specific eligibility.

Each track opens with suggested topics. The [source summaries](../frontend/app/center/exams/guides.ts) link back to selected publications, including the [College Board SAT domains](https://satsuite.collegeboard.org/higher-ed-professionals/sat-validity/content-domains), [Gaokao provincial examples](https://english.www.gov.cn/news/202406/07/content_WS6662aefac6d0868f4e8e7e8f.html), [UCAT format](https://www.ucat.ac.uk/about-ucat/test-format-and-scoring), [CISIA TOLC-I syllabus](https://cisiaonline.it/en/tolc/tolc-i/structure-and-syllabus) and [EPSO reasoning tests](https://selection.eu-careers.europa.eu/en/sample-tests/reasoning-tests). Treat province, institution and year as part of the choice. Summaries are selective and static.

Toggle topic buttons or enter your own text. **Save a personal syllabus** records the exam, institution, destination and selected topics as a private personal note in Research Library. The list can be saved independently of the shorter calendar plan. Open **My syllabi** to reuse or edit a copy. Keep its **Exam Hub · XX** tag and personal note kind to keep it in this view. A syllabus edit leaves existing calendar blocks unchanged. Use distinct plan names for similar papers at different institutions.

## Indian professional and public sector preparation

The [extended catalogue](../frontend/app/center/exams/india.ts) includes banking qualifications, officer and specialist roles, court examinations, law admissions, professional papers, all 30 [GATE 2027 papers](https://gate2027.iitm.ac.in/exam_papers_and_syllabus) and PSU recruitment planning. The [historical GATE users](https://gate2027.iitm.ac.in/opportunities) are labelled separately from role-based preparation. A listing never confirms an open post or the current selection method. Institutions can run independent tests, interviews or other processes. Check each recruitment notice before relying on a paper or year.

## Check the current notice

The links in the planner are references opened by the learner. NEXUS neither fetches their contents nor infers eligibility, dates, fees, marks, difficulty or exam status from them. Topic suggestions are editable planning prompts. They can include optional subjects or omit required material. Check the specific paper and year.

- Look up the [education board directory](https://boardresults.education.gov.in/educational-boards) and [CBSE curriculum](https://cbseacademic.nic.in/curriculum.html). Confirm internal examinations with the school.
- For national and regional civil services, start at [UPSC](https://www.upsc.gov.in/home/) or its [state commission directory](https://www.upsc.gov.in/state-public-service-commissions/).
- See [NTA](https://nta.ac.in/) for entrance and eligibility exams. [JEE Advanced](https://jeeadv.ac.in/) has a separate portal.
- For AIIMS MBBS, start with [NEET UG](https://neet.nta.nic.in/) and check [MCC counselling](https://mcc.nic.in/about-department/). See [AIIMS Exams](https://www.aiimsexams.ac.in/) for INI CET, nursing and related notices. [NBEMS](https://natboard.edu.in/viewnbeexam?exam=neetpg) publishes NEET PG information.
- Consult the relevant university for its current doctoral admission policy. A research or eligibility track alone does not establish admission.

## Practice papers

Choose a track, open **Syllabus** and compare the outline with the linked exam authority where available. **Roadmap** adapts to your first topic, daily minutes and duration. The last two days focus on timed work and correcting mistakes.

**Sample paper PDF** downloads the questions. **Practice → Preview questions** lets you reveal a solution after trying each question. **PDF with answers** adds a separate key with worked calculations, explanations and model answers. Written work is self-reviewed.

| Exam Hub selection | Entries | What you can practise |
| --- | ---: | --- |
| Named tracks | 580 | Six exercises per track, including the original 16 sets. Specialist examples cover robotics, credit risk, audit evidence, judgment writing and language comprehension. |
| Indian regional templates | 468 | Grade or recruitment exercises for the chosen region. Confirm board and local requirements separately. |
| Country templates outside India | 1,743 | Seven broad practice routes per destination. Pick a named exam for a more specific paper. |
| Personal syllabus | User-defined | Written prompts based on your topics. Upload notes in Practice to work from the material itself. |

The [paper catalogue](../frontend/app/center/exams/papers.ts) uses original exercises. The [subject selector](../frontend/app/center/exams/compose.ts) chooses worked examples using the route, subject, level and location. Related exams reuse skills and question patterns with different examples. Broad tracks such as semester exams or employer recruitment illustrate one possible focus. Check the official exam for length, permitted responses, timing, negative marking, language and difficulty.

The same selection produces a repeatable paper. A scheduled test stores its own questions, options and key. Editing the catalogue only affects future practice. The [catalogue test](../frontend/tests/practice.spec.ts) rejects repeated six-question sets even when the order changes. It also checks solution lengths, option uniqueness and stability. These checks cannot establish syllabus alignment or validate every answer.

### Official materials and coverage

### Syllabus source review

All 580 named tracks have an HTTPS starting link as of January 2027. A link may cover one subject, an earlier sitting or a publisher directory. Check the subject code, exam year and any corrections before planning. The 25 employer routes now open the GATE 2027 syllabus directory first. Employer history is a separate reference.

The [reviewed sources](../frontend/app/center/exams/reviewed.ts) cover 311 tracks. Other tracks use the original reference list or GATE paper guides.

| Label | Tracks | How to use it |
| --- | ---: | --- |
| Syllabus | 71 | Read the specified subject requirements, prescribed books or syllabus index. Check coverage in the label. |
| Exam guide | 89 | Check the scheme, example paper, admission bulletin or examination rules. |
| Authority directory | 109 | Locate the latest official notice for the correct intake or recruitment number. |
| Selection needed | 42 | Choose a board, subject, role or institution before selecting a document. |

**Konkur 1406** · Search for Konkur or کنکور. The [ministry announcement](https://t.me/s/msrt_iri/46597) identifies the Sanjesh textbook list. The publisher returned HTTP 403 during review. The app includes a Persian search phrase in case the download is restricted. Verify each book’s code, edition and exclusions against the published list for your group.

**Scope of the refresh** · The January follow-up changes 53 exam references and 25 employer routes. Examples include the Maharashtra CET Cell’s 2027 technical exam syllabi, Zimbabwe’s Advanced Level subject directory, Odisha Civil Services 2026, REET Level I subjects, the 2026 revision of Nepal’s bachelor entrance syllabus and the Bulgarian general education exam programmes. Use the separate notice for a different discipline or stage. The Gaokao analysis describes national papers. Province-specific choices still apply.

**Remaining limits** · Some boards have no single published syllabus for all candidates. Earlier material remains where a newer applicable document could not be established, including the Algerian and Tunisian subject programmes and the REC recruitment example. Some indexed documents restrict direct access. Checking the link in Exam Hub cannot establish availability on the publisher’s site or confirm that a later notice has not superseded it.

The [original reference list](../frontend/app/center/exams/references.ts), reviewed sources and [GATE section links](../frontend/app/center/exams/guides.ts) are maintained by hand. When revising a source, verify the publisher, edition and scope, check access and update the label and guidance together. Personal and regional templates do not inherit a named exam’s references. The editable practice topics are independent of the linked documents.

- Compare the [JEE Main 2027 syllabus](https://jeemain.nta.nic.in/document/syllabus-2027/), [JEE Advanced 2027 syllabus](https://jeeadv.ac.in/syllabus.html) and [NEET UG 2026 syllabus](https://neet.nta.nic.in/document/syllabus-for-neet-ug-2026-examination/) with your target year.
- Open [IIT Madras’s GATE 2027 directory](https://gate2027.iitm.ac.in/exam_papers_and_syllabus) to check section choices. Search **GATE RA** for Robotics and Automation. The legacy **GATE TF** search opens **XE9** for textiles. General aptitude and the XE, XH and XL sections have separate PDFs.
- When updating a source, check the issuer, exam, cycle, stage and URL. Include the scope in the link label. Avoid expiring download links. Leave an unverified outline if you cannot match the notice.

### Practise from a document

- Choose a selectable PDF of up to 25 pages, DOCX or TXT up to 3 MiB, or paste notes. Use OCR separately for scans. The extracted text limit is 100,000 characters.
- Review the text. Choose **MCQ**, **Short**, **Descriptive** or **Mixed**, then **Generate questions**. Complete sentences of 22–400 characters work best. For MCQs include several sentences with different terms.
- The browser masks keywords, offers alternatives from your material and creates recall and explanation prompts. Mixed mode can fall back to short prompts if there are too few alternatives. Up to six questions are produced. **Next excerpts** cycles through the source. **Restore sample paper** returns to the original set.
- Check the preview for ambiguity or missing context. Extraction and generation are mechanical. They cannot verify accuracy or interpret a diagram. No external model, third-party file service or paid API is used.

### Take or schedule a test

**Start practice** keeps answers on the current page. For a durable result, choose a date, planned start time and duration, then **Schedule test**. Owner accounts can upload, export, schedule and submit. A read-only account can try an in-page sample or paste notes. The file itself is discarded. Scheduling stores the questions, keys and referenced excerpts with the test.

Use **Practice tests**, **My plans** or **Calendar** to reopen the paper. Scheduling uses your profile time zone. The time is a reminder in the private calendar. Practice is available from the scheduled day onward. Two tests cannot have the same start time on the same date. The timer is advisory. Exiting loses unsent answers and flags. Submit once to save your answers and score.

Each exact objective answer earns one point. Multiple selections require the full set. Skips count as misses and carry no penalty. Compare written answers with the reference yourself. Written-only attempts add study time without affecting objective accuracy. Review the missed topics, then schedule a new attempt if needed. **Remove test** asks for confirmation before removing the paper and answers together.

## Changing courses and reviewing progress

Open **My plans** and pick an exam. **Edit curriculum** loads the pending topics into the planner. **Change course** opens the catalogue with filters cleared. Select a different exam, adjust the schedule, expand **Review sessions to replace** and confirm the replacement. **Cancel changes** leaves the original calendar untouched. Use **Explore** outside the change flow to add a second course independently.

A revision covers the first 14 unfinished, unscored study sessions at most. Completed and scored entries, saved syllabi and practice tests are excluded. If the remaining plan has more sessions, review another block separately. Conflicts and stale edits reject the entire replacement. Reopen **My plans** to reload the current sessions.

In **My learning profile**, the daily chart covers seven study dates in your account time zone. Minutes come from completed entries. Accuracy divides total correct answers by total attempted questions, and remains blank without scores. Course progress includes all recorded sessions. Premium payments include confirmed initial payments and renewals. Pending checkout attempts do not count.

## Saving a plan

For a three-day sprint, enter one focus topic. Longer plans reserve the last two days for a timed practice session and a correction session. NEXUS uses the other days for topics in the entered order, then recall in the same order if time remains. The maximum is 12 distinct topics per block. The suggested timed practice session is a calendar entry. You can record your own results or schedule a separate paper on that date. Avoid logging the same attempt twice. Dedicated GATE and RBI tools remain available for their supported practice content.

Saving creates one study entry per day with the subject `Exam · <name>`. Multiple blocks with the same name share a progress view. Keep the spelling and capitalisation consistent. The planner checks for existing sessions with that same subject on the proposed days. This is a batch creation safeguard. Individual study edits still permit multiple sessions in a day. Changing an entry's subject moves it between groups. Changing all entries away from a subject removes that group from My plans.

Only completed sessions count toward minutes and accuracy. Accuracy uses total correct answers divided by total attempted questions. A completed scored session below 60% appears for revision. Manual entries use self-reported results. Scheduled tests record objective scores on submission. Calendar entries, dashboard totals and the existing shared study log use the same records. No official scoring, rank prediction, application submission, email or Google Calendar action occurs.

## Verification

Run the [repository checks](../README.md#verification). The [dashboard API tests](../backend/tests/test_dashboard.py) cover anonymous requests, invalid batches, owner isolation, audit records and duplicate days. The [browser tests](../frontend/tests/exams.spec.ts) cover catalogue invariants, search, regional filters, responsive layouts, schedule persistence, editing, calendar visibility and a custom Hindi plan. The [practice API tests](../backend/tests/test_practice.py) and [practice browser tests](../frontend/tests/practice.spec.ts) cover paper generation, isolated access, uploads, answer review, timing and deletion. The tests use generated accounts and never require a live provider login.
