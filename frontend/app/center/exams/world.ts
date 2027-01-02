import type { Exam } from "./catalog";
import { countryName } from "./countries";

const international: Exam[] = [];
const school = "School",
  ug = "Undergraduate",
  pg = "Postgraduate",
  professional = "Professional",
  jobs = "Recruitment";
const degree = "University",
  secondary = "School",
  med = "Health sciences",
  service = "Civil services";
const schoolTopics = "First language, Mathematics, Foreign language, Sciences, Selected subjects";
const general = "Language comprehension, Mathematics, Logical reasoning, Subject paper";
const medical = "Biology, Chemistry, Physics, Quantitative reasoning";
const publicTopics = "Public administration, Current affairs, Reasoning, Written communication";
function track(
  country: string,
  name: string,
  stage: string,
  field: string,
  topics: string,
  institution = "",
  aliases = "",
) {
  international.push({ country, name, stage, field, topics: topics.split(", "), institution, aliases });
}
// Tracks describe study choices. A university can change its selection process between intakes.
track(
  "CN",
  "Gaokao",
  ug,
  degree,
  "Chinese, Mathematics, Foreign language, Provincial electives",
  "Provincial examination authorities",
  "高考 Chinese national college entrance examination China",
);
track(
  "CN",
  "Kaoyan",
  pg,
  degree,
  "Foreign language, Subject papers, Programme requirements",
  "Graduate admissions",
  "考研 postgraduate",
);
track(
  "CN",
  "Guokao",
  jobs,
  service,
  "Administrative aptitude, Applied writing",
  "National civil service",
  "国家公务员考试",
);
track(
  "CN",
  "HSK",
  professional,
  "Languages",
  "Chinese listening, Reading, Writing by level",
  "Chinese Tests Service",
  "汉语水平考试",
);
track("US", "ACT", ug, degree, "English, Mathematics, Reading, Optional science", "ACT");
track(
  "US",
  "AP Calculus AB",
  school,
  secondary,
  "Limits, Derivatives, Integrals, Differential equations",
  "College Board",
);
track(
  "US",
  "AP Computer Science A",
  school,
  secondary,
  "Java foundations, Selection and iteration, Classes, Data collections",
  "College Board",
);
track(
  "US",
  "MCAT",
  pg,
  med,
  "Biochemistry, Physical sciences, Critical analysis, Psychology and sociology",
  "AAMC",
);
track("US", "LSAT", pg, "Law", "Logical reasoning, Reading comprehension, Argumentative writing", "LSAC");
track(
  "US",
  "USMLE Step 1",
  professional,
  med,
  "Organ systems, Pathology, Pharmacology, Foundational sciences",
  "USMLE",
);
track(
  "US",
  "USMLE Step 2 CK",
  professional,
  med,
  "Clinical diagnosis, Treatment decisions, Preventive care, Patient safety",
  "USMLE",
);
track(
  "US",
  "Uniform Bar Examination",
  professional,
  "Law",
  "Legal analysis, Essay writing, Performance tasks",
  "NCBE",
);
track(
  "EU",
  "EPSO reasoning tests",
  jobs,
  service,
  "Verbal reasoning, Numerical reasoning, Abstract reasoning",
  "European Personnel Selection Office",
  "EU institutions concours European Union",
);
track(
  "GB",
  "UCAT",
  ug,
  med,
  "Verbal reasoning, Decision making, Quantitative reasoning, Situational judgement",
  "UCAT Consortium",
  "UK medicine dentistry",
);
track(
  "GB",
  "TMUA",
  ug,
  "Engineering",
  "Mathematical knowledge, Mathematical reasoning",
  "UAT UK",
  "Cambridge Imperial mathematics",
);
track(
  "GB",
  "ESAT",
  ug,
  "Engineering",
  "Mathematics 1, Optional science modules, Mathematics 2",
  "UAT UK",
  "Cambridge Imperial engineering",
);
track(
  "GB",
  "STEP Mathematics",
  ug,
  degree,
  "Pure mathematics, Mechanics, Probability and statistics",
  "University of Cambridge",
);
track("GB", "LNAT", ug, "Law", "Critical reading, Arguments, Essay planning", "LNAT Consortium");
track("GB", "GCSE", school, secondary, schoolTopics, "", "UK England Wales");
track(
  "GB",
  "A levels",
  school,
  secondary,
  "Chosen subjects, Exam board specifications, Practical skills",
  "",
  "UK GCE A-level",
);
track("GB", "Scottish Highers", school, secondary, "Selected courses, Coursework, Exam practice");
track("GB", "SQE1", professional, "Law", "Functioning legal knowledge, Ethics, Applied legal problems");
track(
  "GB",
  "PLAB 1",
  professional,
  med,
  "Clinical assessment, Management, Professional practice",
  "General Medical Council",
);
track(
  "IE",
  "Leaving Certificate",
  school,
  secondary,
  "English, Irish, Mathematics, Elective subjects",
  "State Examinations Commission",
);
track(
  "IE",
  "HPAT Ireland",
  ug,
  med,
  "Logical reasoning, Interpersonal understanding, Non-verbal reasoning",
  "ACER",
);
track(
  "FR",
  "Baccalauréat général",
  school,
  secondary,
  "French, Philosophy, Speciality subjects, Grand oral",
  "Ministry of Education",
  "bac general lycée",
);
track(
  "FR",
  "Concours CPGE scientifiques",
  ug,
  "Engineering",
  "Mathematics, Physics, Engineering science, Oral preparation",
  "",
  "grandes écoles",
);
track("FR", "Concours INSP", jobs, service, publicTopics, "INSP");
track(
  "DE",
  "Abitur",
  school,
  secondary,
  "Language and literature, Social sciences, Mathematics and natural sciences, Land-specific subjects",
  "KMK",
  "Germany German",
);
track("DE", "TestAS", ug, degree, "Core tasks, Subject module, Quantitative problems", "TestAS");
track("DE", "TMS", ug, med, "Pattern matching, Numerical problems, Reading, Memory");
track("DE", "TestDaF", professional, "Languages", "Reading, Listening, Writing, Speaking");
track(
  "IT",
  "TOLC-I",
  ug,
  "Engineering",
  "Mathematics, Logic, Science, Reading comprehension, English",
  "CISIA",
);
track("IT", "TOLC-E", ug, "Management", "Logic, Reading comprehension, Mathematics, English", "CISIA");
track("IT", "IMAT", ug, med, medical + ", Reading and reasoning", "Universitaly");
track("IT", "Esame di maturità", school, secondary, "Italian, Stream subject, Oral examination");
track(
  "ES",
  "PAU",
  ug,
  degree,
  "Spanish language and literature, Foreign language, History or philosophy, Modality subjects",
  "",
  "EBAU EvAU Selectividad",
);
track("ES", "MIR", pg, med, "Clinical science, Medicine, Surgery, Public health");
track("ES", "Oposiciones", jobs, service, "Constitution, Administrative law, Post-specific subjects");
track("PT", "Exames Finais Nacionais", school, secondary, schoolTopics);
track("NL", "VWO eindexamen", school, secondary, "Dutch, English, Profile subjects, Electives");
track(
  "NL",
  "Numerus fixus selection",
  ug,
  degree,
  "Programme criteria, Assigned readings, Selection exercises",
);
track("BE", "Toelatingsexamen arts", ug, med, medical, "", "Flanders");
track("AT", "MedAT-H", ug, med, "Natural sciences, Reading, Cognitive skills, Social skills");
track("AT", "Matura Austria", school, secondary, schoolTopics);
track("CH", "Swiss Maturity", school, secondary, schoolTopics, "", "Maturité Maturität Maturità");
track("CH", "EMS medical aptitude", ug, med, "Visual reasoning, Quantitative reasoning, Text analysis");
track(
  "SE",
  "Högskoleprovet",
  ug,
  degree,
  "Swedish reading, English reading, Quantitative reasoning, Data interpretation",
  "",
  "Swedish Scholastic Aptitude Test",
);
track("FI", "Matriculation examination Finland", school, secondary, schoolTopics, "", "Ylioppilastutkinto");
track("FI", "International UAS Exam", ug, degree, "Reasoning, English, Programme-specific skills");
track("NO", "Eksamen i videregående", school, secondary, schoolTopics);
track("DK", "Studentereksamen STX", school, secondary, schoolTopics);
track(
  "PL",
  "Matura Poland",
  school,
  secondary,
  "Polish, Mathematics, Modern foreign language, Extended subject",
);
track("PL", "LEK", professional, med, "Clinical practice, Medical law, Public health");
track("TR", "YKS", ug, degree, general, "ÖSYM", "TYT AYT YDT");
track("TR", "KPSS", jobs, service, publicTopics, "ÖSYM");
track("TR", "ALES", pg, degree, "Verbal reasoning, Quantitative reasoning", "ÖSYM");
track("UA", "NMT", ug, degree, "Ukrainian language, Mathematics, History of Ukraine, Elective");
track("RU", "EGE", school, secondary, "Russian, Mathematics, Elective papers", "", "ЕГЭ unified state exam");
track("GR", "Panhellenic examinations", ug, degree, "Modern Greek, Chosen orientation subjects");
track("RO", "Bacalaureat", school, secondary, "Romanian, Stream paper, Elective");
track("HU", "Érettségi", school, secondary, schoolTopics);
track("CZ", "Maturita Czechia", school, secondary, schoolTopics);
track("SK", "Maturita Slovakia", school, secondary, schoolTopics);
track("HR", "Državna matura", school, secondary, schoolTopics);
track("SI", "Splošna matura", school, secondary, schoolTopics);
track("BG", "DZI Bulgaria", school, secondary, "Bulgarian language and literature, Profile subject");
track("RS", "Prijemni ispit", ug, degree, general);
track("AL", "Matura Shtetërore", school, secondary, schoolTopics);
track("MK", "State Matura", school, secondary, schoolTopics);
track("ME", "Maturski ispit", school, secondary, schoolTopics);
track("LT", "Valstybiniai brandos egzaminai", school, secondary, schoolTopics);
track("LV", "Centralizētie eksāmeni", school, secondary, schoolTopics);
track("EE", "Riigieksamid", school, secondary, schoolTopics);
track(
  "MT",
  "Matriculation Certificate",
  school,
  secondary,
  "Advanced subjects, Intermediate subjects, Systems of knowledge",
  "University of Malta",
);
track("CY", "Pancyprian Access Examinations", ug, degree, general);
track("MD", "Bacalaureat Moldova", school, secondary, schoolTopics);
track("BY", "Centralised Testing", ug, degree, general);
track("LU", "Diplôme de fin d’études secondaires", school, secondary, schoolTopics);
track(
  "CA",
  "Ontario Secondary School Literacy Test",
  school,
  secondary,
  "Reading comprehension, Written expression",
  "EQAO",
  "OSSLT",
);
track(
  "CA",
  "MCCQE",
  professional,
  med,
  "Clinical decision making, Preventive care, Ethics",
  "Medical Council of Canada",
);
track("CA", "Canadian DAT", ug, med, "Natural sciences, Perceptual ability, Reading comprehension");
track("AU", "HSC NSW", school, secondary, "English, Selected courses, Assessment tasks", "NESA");
track("AU", "VCE", school, secondary, "English group, Selected studies, Practice examinations", "VCAA");
track(
  "AU",
  "UCAT ANZ",
  ug,
  med,
  "Verbal reasoning, Decision making, Quantitative reasoning, Situational judgement",
);
track(
  "AU",
  "GAMSAT",
  pg,
  med,
  "Humanities reasoning, Written communication, Physical and biological sciences",
  "ACER",
);
track(
  "NZ",
  "NCEA",
  school,
  secondary,
  "Achievement standards, Internal assessments, External papers",
  "NZQA",
);
track(
  "JP",
  "Common Test for University Admissions",
  ug,
  degree,
  "Japanese, Mathematics, Languages, Selected subjects",
  "",
  "大学入学共通テスト",
);
track("JP", "EJU", ug, degree, "Academic Japanese, Science or Japan and the world, Mathematics", "JASSO");
track(
  "KR",
  "Suneung",
  ug,
  degree,
  "Korean, Mathematics, English, Korean history, Selected inquiry subjects",
  "",
  "CSAT 수능",
);
track("TW", "GSAT Taiwan", ug, degree, "Chinese, English, Mathematics, Science, Social studies");
track("HK", "HKDSE", school, secondary, "Chinese, English, Mathematics, Elective subjects", "HKEAA");
track("SG", "PSLE", school, secondary, "English, Mother tongue, Mathematics, Science", "SEAB");
track(
  "SG",
  "Singapore GCE A-Level",
  school,
  secondary,
  "General paper, Chosen H1 and H2 subjects, Project work",
  "SEAB",
);
track("MY", "SPM", school, secondary, schoolTopics);
track("MY", "STPM", school, secondary, "General studies, Stream subjects, Coursework");
track(
  "ID",
  "UTBK SNBT",
  ug,
  degree,
  "Scholastic aptitude, Indonesian literacy, English literacy, Mathematical reasoning",
);
track(
  "PH",
  "UPCAT",
  ug,
  degree,
  "Language proficiency, Science, Mathematics, Reading comprehension",
  "University of the Philippines",
);
track(
  "VN",
  "High School Graduation Examination",
  school,
  secondary,
  "Literature, Mathematics, Elective subjects",
);
track("TH", "TGAT", ug, degree, "English communication, Critical thinking, Future skills");
track("PK", "MDCAT", ug, med, medical + ", English");
track("PK", "CSS Pakistan", jobs, service, publicTopics, "FPSC");
track("BD", "BCS Bangladesh", jobs, service, publicTopics);
track("NP", "Lok Sewa", jobs, service, publicTopics);
track("NP", "MECEE BL", ug, med, medical);
track("LK", "Sri Lanka GCE Advanced Level", school, secondary, "Stream subjects, General test");
track(
  "IL",
  "Psychometric Entrance Test",
  ug,
  degree,
  "Verbal reasoning, Quantitative reasoning, English",
  "NITE",
);
track(
  "IR",
  "Konkur",
  ug,
  degree,
  "Exam group and prescribed books, Grade 10 subjects, Grade 11 subjects, Grade 12 subjects, Published exclusions",
  "Sanjesh",
  "کنکور آزمون سراسری Konkoor",
);
track("SA", "Qudurat", ug, degree, "Verbal reasoning, Quantitative reasoning", "", "GAT");
track("KZ", "Unified National Testing", ug, degree, general, "", "UNT");
track("BR", "ENEM", ug, degree, "Languages, Humanities, Natural sciences, Mathematics, Essay", "INEP");
track(
  "BR",
  "FUVEST",
  ug,
  degree,
  "General knowledge, Portuguese, Written responses, Chosen discipline",
  "University of São Paulo",
);
track("MX", "EXANI-II", ug, degree, general, "CENEVAL");
track("MX", "UNAM admission exam", ug, degree, general, "UNAM");
track("CL", "PAES", ug, degree, "Reading, Mathematics, Elective papers", "DEMRE");
track(
  "CO",
  "Saber 11",
  school,
  secondary,
  "Critical reading, Mathematics, Citizenship, Natural sciences, English",
  "ICFES",
);
track("PE", "UNMSM admission", ug, degree, general, "Universidad Nacional Mayor de San Marcos");
track("NG", "UTME", ug, degree, "Use of English, Three programme subjects", "JAMB");
track("NG", "WASSCE Nigeria", school, secondary, schoolTopics, "WAEC");
track("GH", "WASSCE Ghana", school, secondary, schoolTopics, "WAEC");
track("KE", "KCSE", school, secondary, schoolTopics, "KNEC");
track("ZA", "National Senior Certificate", school, secondary, schoolTopics, "", "NSC matric");
track(
  "ZA",
  "National Benchmark Tests",
  ug,
  degree,
  "Academic literacy, Quantitative literacy, Mathematics",
  "",
  "NBT",
);
track("EG", "Thanaweya Amma", school, secondary, schoolTopics);
track("MA", "Baccalauréat Morocco", school, secondary, schoolTopics);
track("DZ", "Baccalauréat Algeria", school, secondary, schoolTopics);
track("TN", "Baccalauréat Tunisia", school, secondary, schoolTopics);
track("ET", "Ethiopian university entrance", ug, degree, general);
track("UG", "UACE", school, secondary, schoolTopics, "UNEB");
track("TZ", "ACSEE", school, secondary, schoolTopics, "NECTA");
track("ZW", "ZIMSEC A Level", school, secondary, schoolTopics, "ZIMSEC");
track(
  "INT",
  "IB Diploma",
  school,
  secondary,
  "Higher level subjects, Standard level subjects, Theory of knowledge, Extended essay",
  "International Baccalaureate",
);
track(
  "INT",
  "Cambridge IGCSE",
  school,
  secondary,
  "Subject syllabuses, Coursework, Past papers",
  "Cambridge International",
);
track(
  "INT",
  "Cambridge International AS & A Level",
  school,
  secondary,
  "Subject content, Practical components, Past papers",
  "Cambridge International",
);
track(
  "INT",
  "CFA Level I",
  professional,
  "Banking & finance",
  "Ethics, Quantitative methods, Economics, Financial statements, Asset classes, Portfolio management",
  "CFA Institute",
);
track(
  "INT",
  "CFA Level II",
  professional,
  "Banking & finance",
  "Valuation, Asset classes, Financial statements, Ethics, Portfolio management",
  "CFA Institute",
);
track(
  "INT",
  "CFA Level III",
  professional,
  "Banking & finance",
  "Portfolio construction, Risk management, Ethics, Chosen pathway",
  "CFA Institute",
);
track(
  "INT",
  "FRM Part I",
  professional,
  "Banking & finance",
  "Risk foundations, Quantitative analysis, Markets, Valuation",
  "GARP",
);
track(
  "INT",
  "FRM Part II",
  professional,
  "Banking & finance",
  "Market risk, Credit risk, Operational risk, Liquidity, Current issues",
  "GARP",
);
track(
  "INT",
  "ACCA",
  professional,
  "Banking & finance",
  "Applied knowledge, Applied skills, Strategic professional papers",
  "ACCA",
);
track("INT", "PMP", professional, "Management", "People, Process, Business environment", "PMI");
track("INT", "OET", professional, "Languages", "Listening, Reading, Writing, Speaking", "OET");
track(
  "INT",
  "Cambridge C1 Advanced",
  professional,
  "Languages",
  "Reading and use of English, Writing, Listening, Speaking",
  "Cambridge English",
);
track(
  "INT",
  "Erasmus Mundus application",
  pg,
  degree,
  "Programme criteria, Academic record, Motivation letter, Interview preparation",
  "",
  "application review",
);
export const worldTracks = international;
export const sharedAuthorities: Record<string, string> = {
  SAT: "College Board",
  IELTS: "IELTS",
  TOEFL: "ETS",
  "PTE Academic": "Pearson",
  DELF: "France Éducation international",
  "Goethe Zertifikat": "Goethe-Institut",
  JLPT: "Japan Foundation",
  "GRE General Test": "ETS",
  GMAT: "GMAC",
};

export function localTemplates(country: string): Exam[] {
  if (["IN", "WORLD", "EUROPE"].includes(country)) return [];
  return [
    [secondary, school, "School examinations", schoolTopics],
    [degree, ug, "University entrance", general],
    [degree, pg, "Postgraduate entrance", "Core discipline, Applied problems, Department interview"],
    [
      degree,
      "PhD & research",
      "Doctoral admission",
      "Methods, Research proposal, Subject paper, Oral defence",
    ],
    ["Academy", ug, "Academy entrance", "Aptitude, Subject assessment, Practical skills, Interview"],
    [service, jobs, "Public service selection", publicTopics],
    [
      "Professional",
      professional,
      "Professional qualification",
      "Standards, Applied skills, Case studies, Professional ethics",
    ],
  ].map(([field, stage, name, topics]) => ({
    country,
    field,
    stage,
    name,
    topics: topics.split(", "),
    template: true,
    aliases: countryName(country),
  }));
}
