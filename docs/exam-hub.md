# Exam Hub

In a signed-in workspace, choose **Exam Hub** or open `/#exams`. The interface works with the local stack and needs no model key, new database tables or paid service. Run the updated API and frontend together using the [local setup](setup/local-development.md).

## What the catalogue covers

The [catalogue](../frontend/app/center/exams/catalog.ts) contains 239 named study tracks. A track can be a specific exam, a stage of a qualification or a broad preparation route such as a semester assessment. Use the stage filter to separate school, undergraduate, postgraduate, doctoral, specialist, professional and recruitment tracks. The state filter narrows results to regional entries. Clear it to see national exams again.

Coverage includes Classes 6–12, secondary and senior secondary boards, scholarships, olympiads, engineering, medicine, agriculture, law, management, teacher eligibility, design, defence, finance, civil services, vocational training, university assessments and research. The catalogue recognises common short names and selected board aliases. It is curated, not a registry of every exam or an indication that applications are open.

For each of India's 36 states and union territories, the planner also offers seven class outlines and six regional templates covering police, local recruitment, judicial services, teacher eligibility, diploma entrance and university entrance. The 468 templates are labelled separately. A school may use another board, and a recruiting authority may cover several territories. Select **Custom exam** to name any other exam and enter your own topics, including in Indian scripts. The interface is in English.

## Check the current notice

The links in the planner are references opened by the learner. NEXUS neither fetches their contents nor infers eligibility, dates, fees, marks, difficulty or exam status from them. Topic suggestions are editable planning prompts. They can include optional subjects or omit required material. Check the specific paper and year.

- Look up the [education board directory](https://boardresults.education.gov.in/educational-boards) and [CBSE curriculum](https://cbseacademic.nic.in/curriculum.html). Confirm internal examinations with the school.
- For national and regional civil services, start at [UPSC](https://www.upsc.gov.in/home/) or its [state commission directory](https://www.upsc.gov.in/state-public-service-commissions/).
- See [NTA](https://nta.ac.in/) for entrance and eligibility exams. [JEE Advanced](https://jeeadv.ac.in/) has a separate portal.
- For AIIMS MBBS, start with [NEET UG](https://neet.nta.nic.in/) and check [MCC counselling](https://mcc.nic.in/about-department/). See [AIIMS Exams](https://www.aiimsexams.ac.in/) for INI CET, nursing and related notices. [NBEMS](https://natboard.edu.in/viewnbeexam?exam=neetpg) publishes NEET PG information.
- Consult the relevant university for its current doctoral admission policy. A research or eligibility track alone does not establish admission.

## Saving a plan

For a three-day sprint, enter one focus topic. Longer plans reserve the last two days for a timed practice session and a correction session. NEXUS uses the other days for topics in the entered order, then recall in the same order if time remains. The maximum is 12 distinct topics per block. The suggested timed practice session is a calendar entry. Bring your own questions and record attempts and correct answers. Dedicated GATE and RBI tools remain available for their supported practice content.

Saving creates one study entry per day with the subject `Exam · <name>`. Multiple blocks with the same name share a progress view. Keep the spelling and capitalisation consistent. The planner checks for existing sessions with that same subject on the proposed days. This is a batch creation safeguard. Individual study edits still permit multiple sessions in a day. Changing an entry's subject moves it between groups. Changing all entries away from a subject removes that group from My plans.

Only completed sessions count toward minutes and accuracy. Accuracy uses total correct answers divided by total attempted questions. A completed scored session below 60% appears for revision. These are self-reported results. Calendar entries, dashboard totals and the existing shared study log use the same records. No official scoring, rank prediction, application submission, email or Google Calendar action occurs.

## Verification

Run the [repository checks](../README.md#verification). The [dashboard API tests](../backend/tests/test_dashboard.py) cover anonymous requests, invalid batches, owner isolation, audit records and duplicate days. The [browser tests](../frontend/tests/exams.spec.ts) cover catalogue invariants, search, regional filters, responsive layouts, schedule persistence, editing, calendar visibility and a custom Hindi plan. The tests use generated accounts and never require a live provider login.
