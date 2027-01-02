import { reviewedMaterial } from "./reviewed";
import type { Exam } from "./catalog";
import { officialReference, type Reference } from "./references";

type Summary = { note: string; units?: string[] };
type Guide = Reference & Summary & { sections?: Reference[] };
// Short original summaries of selected components, with the relevant cycle where available.
const guides: Record<string, Summary> = {
  "JEE Main": {
    note: "Paper 1 preparation for engineering. Work through single-answer questions and numerical entries. Verify this year's rounding and marking rules.",
    units: [
      "Mathematics · Functions, algebra, calculus, coordinate geometry, vectors and probability",
      "Physics · Motion, energy, rotation, thermodynamics, waves, electricity, optics and modern physics",
      "Chemistry · Bonding, equilibrium, kinetics, periodicity, coordination compounds and organic reactions",
      "Practical skills · Check measurements, graphs, experimental errors and laboratory chemistry",
    ],
  },
  "JEE Advanced": {
    note: "Prepare physics, chemistry and mathematics for both papers. Practise reasoning across chapters and read the scoring instructions in each section before choosing one or more options.",
    units: [
      "Mathematics · Complex numbers, matrices, probability, coordinate geometry, calculus and vectors",
      "Physics · Mechanics, waves, thermal physics, electromagnetism, optics and atomic physics",
      "Chemistry · Thermodynamics, equilibria, electrochemistry, kinetics, inorganic trends and reaction mechanisms",
      "Technique · Derive before substituting. Check limiting cases and every option independently.",
    ],
  },
  "NEET UG": {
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
    note: "Pair timed reasoning and data sets with written communication. Check the current recruitment notice for writing tasks and timings.",
    units: [
      "Aptitude · Percentages, series, ratios, charts and puzzles",
      "Awareness · Banking concepts and current developments",
      "English · Passage inference, clarity and editing",
      "Writing practice · Prepare a concise email and summarise findings in a report",
    ],
  },
  SAT: {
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
    note: "The linked national paper analysis is an example. Chinese, maths and a foreign language form the common core. The other subjects vary by province. Confirm your province, cohort and target programme before building your plan.",
    units: [
      "Chinese · Close reading and essay practice",
      "Mathematics · Functions, geometry and probability practice",
      "Foreign language · Comprehension and writing",
      "3+1+2 model · Choose physics or history, then two of politics, geography, chemistry and biology",
      "3+3 model · Select three subjects under the local rules",
    ],
  },
  UCAT: {
    note: "Practise interpreting unfamiliar evidence under time pressure.",
    units: [
      "Verbal reasoning · Check statements against a passage",
      "Decision making · Evaluate arguments and conditional evidence",
      "Quantitative reasoning · Draw conclusions from numeric data",
      "Situational judgement · Assess professional responses and priorities",
    ],
  },
  TMUA: {
    note: "Work through applications of mathematical knowledge and then mathematical reasoning, including logic and proof.",
  },
  "TOLC-I": {
    note: "Review algebra and geometry, logical deductions, physics and chemistry, and comprehension. Check the separate English component and your university’s requirements.",
  },
  "Baccalauréat général": {
    note: "Prepare written and oral French, philosophy, the two chosen specialities and the Grand oral. Check the session for changes to earlier assessments, including mathematics.",
  },
  Abitur: {
    note: "Languages, social sciences and mathematics or natural sciences are major areas. Paper choices, written and oral assessments depend on your Land and school.",
  },
  "EPSO reasoning tests": {
    note: "Read short passages, interpret tables and complete visual patterns. Other selection tests depend on the competition notice.",
  },
  "GRE General Test": {
    note: "Work on reading and sentence completion, quantitative comparison and interpreting data, then write a supported response to an issue.",
  },
  IELTS: {
    note: "For Academic, practise following recorded conversations, analysing passages, describing visual information, writing an argument and speaking in an interview.",
  },
  "CLAT UG": {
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
    units: [
      "Reasoning · Ordering, arrangements and logical deductions",
      "Data · Charts, estimation, ratios and changes in percentage",
      "Awareness · Economy, banking and financial terminology",
      "Writing · Essay and comprehension under a time limit",
    ],
    note: "Main objective sections include reasoning, financial and banking awareness, English, and data analysis. Check the recruitment notice for the preliminary stage, descriptive work and selection process.",
  },
  JAIIB: {
    note: "Study the banking sector in the Indian economy, routine operations, financial statements, retail products and customer wealth management.",
  },
  CAIIB: {
    note: "Cover management decisions, bank finance, business finance, banking regulation and one chosen elective. Check the current elective list.",
  },
  "Delhi Judicial Service": {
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
    note: "The paper-specific outline covers mathematical foundations, hardware, programming, theory, operating systems, databases and networks. Prepare general aptitude separately.",
  },
};

const gateDirectory = "https://gate2027.iitm.ac.in/exam_papers_and_syllabus";
const gateSections: Record<string, string[]> = {
  XE: [
    "Engineering mathematics",
    "Fluid mechanics",
    "Materials science",
    "Solid mechanics",
    "Thermodynamics",
    "Polymer science and engineering",
    "Food technology",
    "Atmospheric and oceanic sciences",
    "Energy science",
    "Textile engineering and fibre science",
  ],
  XH: [
    "Reasoning and comprehension",
    "Economics",
    "English",
    "Linguistics",
    "Philosophy",
    "Psychology",
    "Sociology",
  ],
  XL: ["Chemistry", "Biochemistry", "Botany", "Microbiology", "Zoology", "Food technology"],
};
function gatePDF(code: string, title: string): Reference {
  return {
    label: code + " · " + title + " (PDF)",
    url: "https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/" + code + "_GATE2027_Syllabus.pdf",
  };
}
function gateGuide(name: string): Guide {
  const ga = gatePDF("GA", "General aptitude");
  const code = name.slice(5);
  const subjects = Object.hasOwn(gateSections, code) ? gateSections[code] : [];
  const directory = { label: "IIT Madras · GATE 2027 paper directory", url: gateDirectory };
  const link = /^(AE|AG|AR|BM|BT|CE|CH|CS|CY|DA|EC|EE|ES|EY|GE|GG|IN|MA|ME|MN|MT|NM|PE|PH|PI|RA|ST)$/.test(
    code,
  )
    ? gatePDF(code, "GATE 2027 syllabus")
    : code === "TF"
      ? gatePDF("XE9", "GATE 2027 textile syllabus")
      : directory;
  return {
    ...link,
    note:
      code === "TF"
        ? "TF is a legacy code. Textile Engineering and Fibre Science is section XE9 in 2027. Check the XE requirements before choosing sections."
        : (guides[name]?.note ??
          "The 2027 directory covers general aptitude and paper-specific content. Check compulsory and optional sections before making your plan."),
    sections: [
      ga,
      ...subjects.map((title, i) => gatePDF(code + i, title)),
      ...(code === "TF" ? [gatePDF("XE0", "Engineering mathematics")] : []),
      ...(link === directory ? [] : [directory]),
    ],
  };
}
export function guideFor(exam: Exam): Guide | undefined {
  if (exam.personal || exam.template) return undefined;
  if (exam.name.endsWith("· GATE route"))
    return {
      label: "IIT Madras · GATE 2027 paper syllabi",
      url: gateDirectory,
      note: "Choose your GATE paper for the syllabus. Past use of GATE scores does not establish current hiring. Check the employer’s notice for eligible disciplines and score years.",
      sections: [
        { label: "IIT Madras · historical GATE users", url: "https://gate2027.iitm.ac.in/opportunities" },
      ],
    };
  if (exam.institution === "GATE" || exam.name === "GATE") return gateGuide(exam.name);
  const review = reviewedMaterial(exam.name);
  if (review) {
    if (!review.url) return undefined;
    return {
      label: review.label,
      url: review.url,
      units: review.units,
      sections: review.sections,
      note:
        review.note ??
        (review.kind === "Syllabus"
          ? "Check the syllabus year and paper code before choosing topics."
          : review.kind === "Exam guide"
            ? "Use the guide to check the paper format and subjects. Confirm the full syllabus for your sitting."
            : "Find your programme and the latest exam notice in the authority directory."),
    };
  }
  const source = officialReference(exam.name);
  if (!source) return undefined;
  const summary = Object.hasOwn(guides, exam.name) ? guides[exam.name] : undefined;
  return {
    ...source,
    ...summary,
    note:
      summary?.note ??
      "Start with the linked authority document. Check your cycle, subject and stage against its updates. The editable topic list below is a practice outline.",
  };
}
