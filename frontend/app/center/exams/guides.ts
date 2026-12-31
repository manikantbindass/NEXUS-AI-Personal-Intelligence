import type { Exam } from "./catalog";

type Guide = { label: string; url: string; note: string; units?: string[] };
// Short original summaries of selected components, with the relevant cycle where available.
const guides: Record<string, Guide> = {
  "JEE Main": {
    label: "NTA · JEE Main 2026 syllabus and bulletin",
    url: "https://jeemain.nta.nic.in/2026-archive/",
    note: "Paper 1 preparation for engineering. Work through single-answer questions and numerical entries. Verify this year's rounding and marking rules.",
    units: [
      "Mathematics · Functions, algebra, calculus, coordinate geometry, vectors and probability",
      "Physics · Motion, energy, rotation, thermodynamics, waves, electricity, optics and modern physics",
      "Chemistry · Bonding, equilibrium, kinetics, periodicity, coordination compounds and organic reactions",
      "Practical skills · Check measurements, graphs, experimental errors and laboratory chemistry",
    ],
  },
  "JEE Advanced": {
    label: "IIT · 2026 Paper 1 with key (PDF)",
    url: "https://jeeadv.ac.in/past_qps/2026_1_English.pdf",
    note: "Prepare physics, chemistry and mathematics for both papers. Practise reasoning across chapters and read the scoring instructions in each section before choosing one or more options.",
    units: [
      "Mathematics · Complex numbers, matrices, probability, coordinate geometry, calculus and vectors",
      "Physics · Mechanics, waves, thermal physics, electromagnetism, optics and atomic physics",
      "Chemistry · Thermodynamics, equilibria, electrochemistry, kinetics, inorganic trends and reaction mechanisms",
      "Technique · Derive before substituting. Check limiting cases and every option independently.",
    ],
  },
  "NEET UG": {
    label: "NTA · NEET UG syllabus and bulletin directory",
    url: "https://neet.nta.nic.in/documents/page/4/",
    note: "Plan for single-answer questions across physics, chemistry and biology. Use the notified syllabus for your year to confirm unit coverage.",
    units: [
      "Physics · Mechanics, heat, electricity, magnetism, optics and measurement",
      "Chemistry · Atomic structure, bonding, thermodynamics, equilibrium and organic transformations",
      "Botany · Diversity, plant structure, physiology, photosynthesis and ecology",
      "Zoology · Animal organisation, human physiology, reproduction and health",
      "Shared biology · Cells, inheritance, evolution and biotechnology",
    ],
  },
  "SBI PO": {
    label: "SBI · 2025–26 descriptive test correction (PDF)",
    url: "https://sbi.co.in/documents/77530/0/corrigendum.pdf/98dc9b0d-9edb-7756-11ef-cd945e8bef42?t=1756993788841",
    note: "Pair timed reasoning and data sets with written communication. Read the correction for the relevant recruitment cycle.",
    units: [
      "Aptitude · Percentages, series, ratios, charts and puzzles",
      "Awareness · Banking concepts and current developments",
      "English · Passage inference, clarity and editing",
      "Writing practice · Prepare a concise email and summarise findings in a report",
    ],
  },
  SAT: {
    label: "College Board · SAT content domains",
    url: "https://satsuite.collegeboard.org/higher-ed-professionals/sat-validity/content-domains",
    note: "Reading and Writing examines how you interpret and improve a text. Math combines modelling, equations, data and geometry.",
    units: [
      "Reading · Find central claims and support an inference with evidence",
      "Language · Identify purpose, compare passages and infer word meanings",
      "Revision · Choose transitions and combine notes for a specific purpose",
      "Editing · Boundaries between sentences, agreement and punctuation",
      "Algebra · Linear models, systems and inequalities",
      "Advanced math · Nonlinear functions and equivalent expressions",
      "Data · Ratios, scatterplots, probability and sampling",
      "Geometry · Angles, circles, volume and right triangles",
    ],
  },
  Gaokao: {
    label: "China · National and provincial examples, 2024",
    url: "https://english.www.gov.cn/news/202406/07/content_WS6662aefac6d0868f4e8e7e8f.html",
    note: "Chinese, maths and a foreign language form the common core. The other subjects vary by province. Confirm your province, cohort and target programme before building your plan.",
    units: [
      "Chinese · Close reading and essay practice",
      "Mathematics · Functions, geometry and probability practice",
      "Foreign language · Comprehension and writing",
      "3+1+2 model · Choose physics or history, then two of politics, geography, chemistry and biology",
      "3+3 model · Select three subjects under the local rules",
    ],
  },
  UCAT: {
    label: "UCAT Consortium · Test format",
    url: "https://www.ucat.ac.uk/about-ucat/test-format-and-scoring",
    note: "Practise interpreting unfamiliar evidence under time pressure.",
    units: [
      "Verbal reasoning · Check statements against a passage",
      "Decision making · Evaluate arguments and conditional evidence",
      "Quantitative reasoning · Draw conclusions from numeric data",
      "Situational judgement · Assess professional responses and priorities",
    ],
  },
  TMUA: {
    label: "UAT UK · TMUA",
    url: "https://esat-tmua.ac.uk/about-the-tests/tmua-test/",
    note: "Work through applications of mathematical knowledge and then mathematical reasoning, including logic and proof.",
  },
  "TOLC-I": {
    label: "CISIA · TOLC-I structure",
    url: "https://cisiaonline.it/en/tolc/tolc-i/structure-and-syllabus",
    note: "Review algebra and geometry, logical deductions, physics and chemistry, and comprehension. Check the separate English component and your university’s requirements.",
  },
  "Baccalauréat général": {
    label: "Éduscol · Terminal examinations",
    url: "https://eduscol.education.gouv.fr/5706/les-epreuves-terminales-du-baccalaureat-general",
    note: "Prepare written and oral French, philosophy, the two chosen specialities and the Grand oral. Check the session for changes to earlier assessments, including mathematics.",
  },
  Abitur: {
    label: "KMK · Upper secondary qualification",
    url: "https://www.kmk.org/en/bildungsministerkonferenz/vertiefende-bildungsinhalte/educational-paths-and-qualifications/upper-secondary-level-gymnasiale-oberstufe-and-abitur.html",
    note: "Languages, social sciences and mathematics or natural sciences are major areas. Paper choices, written and oral assessments depend on your Land and school.",
  },
  "EPSO reasoning tests": {
    label: "EPSO · Reasoning samples",
    url: "https://selection.eu-careers.europa.eu/en/sample-tests/reasoning-tests",
    note: "Read short passages, interpret tables and complete visual patterns. Other selection tests depend on the competition notice.",
  },
  "GRE General Test": {
    label: "ETS · GRE General Test",
    url: "https://www.ets.org/gre/test-takers/general-test/prepare/test-structure.html",
    note: "Work on reading and sentence completion, quantitative comparison and interpreting data, then write a supported response to an issue.",
  },
  IELTS: {
    label: "IELTS · Academic format",
    url: "https://ielts.org/take-a-test/test-types/ielts-academic-test/",
    note: "For Academic, practise following recorded conversations, analysing passages, describing visual information, writing an argument and speaking in an interview.",
  },
  "CLAT UG": {
    label: "Consortium of NLUs · CLAT 2026",
    url: "https://clat2026.consortiumofnlus.ac.in/clat-2026/ug-syllabus.html",
    note: "Practise applying supplied rules to new facts, checking reasoning in passages and interpreting short numerical sets.",
    units: [
      "English · Claims, vocabulary in context and inference",
      "Current affairs · Events and their historical context",
      "Legal reasoning · Apply a principle to a changed fact pattern",
      "Logical reasoning · Test assumptions and arguments",
      "Quantitative techniques · Extract figures and compare proportions",
    ],
  },
  "IBPS PO": {
    label: "IBPS · PO/MT XV recruitment notice (PDF)",
    units: [
      "Reasoning · Ordering, arrangements and logical deductions",
      "Data · Charts, estimation, ratios and changes in percentage",
      "Awareness · Economy, banking and financial terminology",
      "Writing · Essay and comprehension under a time limit",
    ],
    url: "https://ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XV_10.7.25.pdf#page=15",
    note: "Main objective sections include reasoning, financial and banking awareness, English, and data analysis. Check the recruitment notice for the preliminary stage, descriptive work and selection process.",
  },
  JAIIB: {
    label: "IIBF · JAIIB",
    url: "https://www.iibf.org.in/jaiib-junior-associate-IIBF",
    note: "Study the banking sector in the Indian economy, routine operations, financial statements, retail products and customer wealth management.",
  },
  CAIIB: {
    label: "IIBF · CAIIB 2026",
    url: "https://iibf.org.in/documents/RulesSyllabus/2026/FlagshipCourses/60%20-%20CAIIB_24.07.25_Change_Final%20Website_23.02.2026.PDF",
    note: "Cover management decisions, bank finance, business finance, banking regulation and one chosen elective. Check the current elective list.",
  },
  "Delhi Judicial Service": {
    label: "Delhi High Court · Rules, February 2026",
    url: "https://www.delhihighcourt.nic.in/files/2026-02/notifications-and-practice-directions/djs_rules_as_on_09.02.2026_1.pdf",
    note: "Review the notified statute list for each stage, including transitional provisions. A state’s syllabus cannot be assumed to apply to another jurisdiction.",
    units: [
      "Preliminary · English, public affairs and prescribed legislation",
      "Mains · General knowledge, writing and translation",
      "Civil law · Substantive rights, procedure and evidence across two papers",
      "Criminal law · Offences, procedure and evidence",
      "Viva · Explain legal reasoning aloud",
    ],
  },
  "GATE CS": {
    label: "IIT Guwahati · GATE CS 2026",
    url: "https://gate2026.iitg.ac.in/doc/GATE2026_Syllabus/CS_2026_Syllabus.pdf",
    note: "The paper-specific outline covers mathematical foundations, hardware, programming, theory, operating systems, databases and networks. Prepare general aptitude separately.",
  },
};

export function guideFor(exam: Exam): Guide | undefined {
  if (exam.name.endsWith("· GATE route"))
    return {
      label: "IIT Guwahati · Historical GATE users",
      url: "https://gate2026.iitg.ac.in/opportunities.html",
      note: "This employer has used GATE scores in the past. Check current vacancies, accepted papers, degrees, score years and application rules with the employer. Select the applicable GATE paper for technical topics.",
    };
  if (Object.hasOwn(guides, exam.name)) return guides[exam.name];
  if (exam.institution === "GATE" || exam.name === "GATE")
    return {
      label: "IIT Guwahati · GATE 2026 paper directory",
      url: "https://gate2026.iitg.ac.in/exam-papers-and-syllabus.html",
      note: "Use the syllabus for your paper code and year. Check any compulsory and optional sections. The topics below are starting points.",
    };
  return undefined;
}
