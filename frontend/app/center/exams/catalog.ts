import { countryName, inArea } from "./countries";
import { domestic } from "./india";
import { worldTracks, localTemplates, sharedAuthorities } from "./world";
// Study starting points, never eligibility rules or an official syllabus.
export const sources = {
  UPSC: "https://www.upsc.gov.in/home/",
  "State commissions": "https://www.upsc.gov.in/state-public-service-commissions/",
  "Board directory": "https://boardresults.education.gov.in/educational-boards",
  CBSE: "https://cbseacademic.nic.in/curriculum.html",
  NTA: "https://nta.ac.in/",
  "JEE Advanced": "https://jeeadv.ac.in/",
  "NEET UG": "https://neet.nta.nic.in/",
  AIIMS: "https://www.aiimsexams.ac.in/",
  NBEMS: "https://natboard.edu.in/viewnbeexam?exam=neetpg",
  SSC: "https://ssc.gov.in/",
  IBPS: "https://www.ibps.in/",
  CTET: "https://ctet.nic.in/",
  RBI: "https://www.rbi.org.in/",
  ICAI: "https://www.icai.org/",
  "Consortium of NLUs": "https://consortiumofnlus.ac.in/",
};

export type Exam = {
  personal?: boolean;
  country?: string;
  institution?: string;
  name: string;
  field: string;
  stage: string;
  topics: string[];
  aliases: string;
  region?: string;
  template?: boolean;
  source?: keyof typeof sources;
};

const exams: Exam[] = [];
function add(
  field: string,
  stage: string,
  names: string,
  topics: string,
  source?: Exam["source"],
  aliases = "",
  region?: string,
) {
  for (const name of names.split("|")) {
    exams.push({ name, field, stage, topics: topics.split(", "), source, aliases, region });
  }
}

const civil =
  "Indian polity, History and culture, Geography, Economy, Environment, Current affairs, Aptitude, Answer writing";
const pcm = "Physics, Chemistry, Mathematics";
const pcb = "Biology, Physics, Chemistry";
const reasoning = "Quantitative aptitude, Reasoning, English, General awareness";
const research =
  "Research methods, Subject fundamentals, Literature review, Data interpretation, Proposal and interview";
const medicine = "Basic sciences, Pathology, Pharmacology, Medicine, Surgery, Clinical cases";
const teaching = "Child development, Pedagogy, Languages, Subject knowledge";
const ug = "Undergraduate";
const pg = "Postgraduate";
const phd = "PhD & research";
const jobs = "Recruitment";
const school = "School";
const govt = "Civil services";
const engineering = "Engineering";
const health = "Health sciences";
const college = "University";
const business = "Management";
const law = "Law";
const creative = "Design & arts";
const banking = "Banking & finance";
const services = "Government jobs";
const defence = "Defence";
const profession = "Professional";
const teach = "Teaching";

add(
  govt,
  jobs,
  "UPSC Civil Services",
  civil,
  "UPSC",
  "CSE IAS IPS IFS prelims mains civil service संघ लोक सेवा आयोग सिविल सेवा",
);
add(engineering, ug, "JEE Main", pcm, "NTA", "Joint Entrance Examination NIT IIIT JEE Mains");
add(health, ug, "NEET UG", pcb, "NEET UG", "AIIMS AIMS MBBS BDS medical undergraduate");
add(
  college,
  ug,
  "CUET UG",
  "Language, Domain subjects, General aptitude",
  "NTA",
  "Common University Entrance Test",
);
add(
  college,
  pg,
  "CUET PG",
  "Selected paper, Core concepts, Applied problems",
  "NTA",
  "Common University Entrance Test",
);
add(
  college,
  phd,
  "UGC NET",
  "Teaching aptitude, Research aptitude, Reasoning, Subject paper",
  "NTA",
  "JRF assistant professor Ph.D.",
);
add(
  engineering,
  pg,
  "GATE",
  "General aptitude, Core paper, Numerical practice",
  undefined,
  "MTech engineering graduate aptitude",
);
add(
  banking,
  jobs,
  "RBI Grade B",
  "Economics, Finance, Management, English writing, Reasoning",
  "RBI",
  "Reserve Bank of India",
);
add(engineering, ug, "JEE Advanced", pcm, "JEE Advanced", "IIT Joint Entrance Examination");
add(
  govt,
  jobs,
  "UPSC Indian Forest Service",
  "General studies, Environmental science, Optional subjects, English",
  "UPSC",
  "IFoS",
);
add(
  engineering,
  jobs,
  "UPSC Engineering Services",
  "Engineering aptitude, Discipline fundamentals, Technical writing",
  "UPSC",
  "ESE IES",
);
add(
  govt,
  jobs,
  "UPSC Indian Economic Service",
  "Economics, Statistics, Indian economy, General studies",
  "UPSC",
  "IES",
);
add(
  govt,
  jobs,
  "UPSC Indian Statistical Service",
  "Statistics, Probability, General studies, English",
  "UPSC",
  "ISS",
);
add(health, jobs, "UPSC Combined Medical Services", medicine, "UPSC", "CMS");
add(health, pg, "NEET PG", medicine, "NBEMS", "medical MD MS");
add(health, pg, "INI CET", medicine, "AIIMS", "AIMS AIIMS Institute of National Importance MD MS MDS");
add(health, pg, "NEET MDS", "Dental anatomy, Pathology, Clinical dentistry");
add(health, "Specialist", "NEET SS|INI SS", "Specialty theory, Clinical reasoning, Case discussion");
add(health, ug, "AIIMS BSc Nursing", pcb + ", General knowledge", "AIIMS", "AIMS");
add(
  health,
  pg,
  "AIIMS MSc Nursing",
  "Nursing foundations, Community health, Clinical nursing",
  "AIIMS",
  "AIMS",
);
add(
  health,
  jobs,
  "AIIMS NORCET",
  "Nursing practice, Clinical cases, Aptitude",
  "AIIMS",
  "staff nursing officer",
);
add(health, pg, "GPAT", "Pharmacology, Pharmaceutics, Pharmaceutical chemistry, Pharmacognosy");
add(health, pg, "AIAPGET", "Selected AYUSH discipline, Principles, Clinical cases", "NTA");
add(
  college,
  phd,
  "Joint CSIR UGC NET",
  "General aptitude, Core science, Analytical questions",
  "NTA",
  "JRF fellowship",
);
add(
  college,
  phd,
  "University PhD entrance|PhD coursework|Doctoral comprehensive exam|PhD viva",
  research,
  undefined,
  "Ph.D. RET PET doctorate thesis",
);
add(
  college,
  phd,
  "TIFR GS|JEST",
  "Subject theory, Mathematical methods, Research problems",
  undefined,
  "PhD research fellowship",
);
add(
  college,
  pg,
  "IIT JAM",
  "Core discipline, Mathematical tools, Data analysis",
  undefined,
  "masters science",
);
add(college, ug, "IISER IAT|NEST", pcm + ", Biology", undefined, "integrated MSc science");
add(college, pg, "NIMCET", "Mathematics, Reasoning, Computer awareness, English", undefined, "MCA");
add(
  college,
  ug,
  "UG semester exams|UG practicals",
  "Major paper, Electives, Practical work, Viva",
  undefined,
  "BA BSc BCom BTech BBA BCA undergraduate university internal finals",
);
add(
  college,
  pg,
  "PG semester exams|PG dissertation viva",
  "Core papers, Specialisation, Research methods, Viva",
  undefined,
  "MA MSc MCom MTech MBA MCA postgraduate university",
);
add(college, ug, "ICAR UG via CUET", pcb + ", Agriculture", "NTA", "agricultural sciences");
add(college, pg, "ICAR AIEEA PG", "Agricultural science, Selected discipline, Applied problems", "NTA");
add(college, phd, "ICAR AICE JRF SRF", "Agricultural research, Core discipline, Statistics", "NTA", "PhD");
add(engineering, ug, "BITSAT|VITEEE|SRMJEEE|MET|COMEDK UGET|AEEE", pcm + ", Aptitude", undefined, "BTech");
add(engineering, ug, "NATA|JEE Main BArch", "Drawing, Spatial reasoning, Architecture aptitude, Mathematics");
add(
  creative,
  ug,
  "UCEED|NID DAT BDes|NIFT BDes",
  "Observation, Visual reasoning, Sketching, Design thinking",
);
add(creative, pg, "CEED|NID DAT MDes|NIFT MDes", "Design analysis, Visual communication, Portfolio review");
add(
  creative,
  ug,
  "Fine arts entrance|Performing arts audition",
  "Theory, Composition, Portfolio or performance",
);
add(
  business,
  pg,
  "CAT|XAT|CMAT|MAT|NMAT|SNAP",
  "Quantitative aptitude, Data interpretation, Logical reasoning, Verbal ability",
  undefined,
  "MBA IIM",
);
add(
  business,
  ug,
  "IPMAT|JIPMAT",
  "Quantitative aptitude, Verbal ability, Reasoning",
  undefined,
  "IIM management",
);
add(
  college,
  ug,
  "NCHM JEE",
  "Numerical ability, English, Reasoning, Service aptitude",
  "NTA",
  "hotel management hospitality",
);
add(
  law,
  ug,
  "CLAT UG",
  "Legal reasoning, English, Current affairs, Quantitative techniques, Logic",
  "Consortium of NLUs",
  "law LLB",
);
add(law, pg, "CLAT PG", "Constitutional law, Jurisprudence, Case analysis", "Consortium of NLUs", "law LLM");
add(law, ug, "AILET UG", "English, Logical reasoning, Current affairs");
add(law, pg, "AILET PG", "Constitutional law, Criminal law, Legal theory");
add(law, profession, "AIBE", "Constitution, Procedure, Professional ethics", undefined, "bar advocate");
add(
  banking,
  profession,
  "CA Foundation",
  "Accounting, Business law, Quantitative aptitude, Business economics",
  "ICAI",
  "chartered accountant",
);
add(
  banking,
  profession,
  "CA Intermediate",
  "Advanced accounting, Corporate laws, Taxation, Cost accounting, Auditing, Financial management",
  "ICAI",
  "chartered accountant",
);
add(
  banking,
  profession,
  "CA Final",
  "Financial reporting, Financial management, Auditing, Direct tax, Indirect tax, Business cases",
  "ICAI",
  "chartered accountant",
);
add(
  banking,
  profession,
  "CMA Foundation|CMA Intermediate|CMA Final",
  "Cost accounting, Financial accounting, Business law",
);
add(
  law,
  profession,
  "CSEET|CS Executive|CS Professional",
  "Company law, Business environment, Communication",
  undefined,
  "company secretary ICSI",
);
add(
  services,
  jobs,
  "SSC CGL|SSC CHSL|SSC MTS|SSC GD|SSC CPO|SSC Stenographer|SSC Selection Post",
  reasoning,
  "SSC",
  "staff selection",
);
add(engineering, jobs, "SSC JE", "Engineering discipline, Reasoning, General awareness", "SSC");
add(
  services,
  jobs,
  "RRB NTPC|Railway Group D|RRB ALP|RRB Technician|RRB JE",
  "Mathematics, General science, Reasoning, Technical topics",
  undefined,
  "railways railway recruitment board",
);
add(
  services,
  jobs,
  "UPSC EPFO EO AO|UPSC EPFO APFC",
  "Labour laws, Social security, Accounting, General studies",
  "UPSC",
);
add(
  banking,
  jobs,
  "IBPS PO|IBPS Clerk CSA|IBPS SO|IBPS RRB Office Assistant|IBPS RRB Officer",
  reasoning + ", Banking awareness",
  "IBPS",
);
add(
  banking,
  jobs,
  "SBI PO|SBI Clerk|RBI Assistant|LIC AAO|LIC ADO|NIACL AO",
  reasoning + ", Financial awareness",
  undefined,
  "bank insurance",
);
add(
  banking,
  jobs,
  "NABARD Grade A|SEBI Grade A|IRDAI Assistant Manager|SIDBI Grade A",
  reasoning + ", Economics, Sector knowledge",
);
add(
  defence,
  jobs,
  "UPSC NDA & NA",
  "Mathematics, English, General knowledge",
  "UPSC",
  "national defence academy navy",
);
add(
  defence,
  jobs,
  "UPSC CDS",
  "English, General knowledge, Elementary mathematics",
  "UPSC",
  "combined defence services",
);
add(
  defence,
  jobs,
  "UPSC CAPF AC",
  "General ability, Essay writing, Comprehension",
  "UPSC",
  "assistant commandant",
);
add(
  defence,
  jobs,
  "AFCAT|Army Agniveer CEE|Navy Agniveer SSR|Agniveervayu",
  "English, Numerical ability, Reasoning, General awareness",
  undefined,
  "air force defence military",
);
add(teach, profession, "CTET Paper I|CTET Paper II", teaching, "CTET", "central teacher eligibility");
add(teach, jobs, "KVS teacher recruitment|NVS teacher recruitment", teaching, undefined, "PRT TGT PGT");
add(
  teach,
  ug,
  "NCET",
  "Teaching aptitude, Languages, Domain subjects",
  "NTA",
  "ITEP integrated teacher education",
);
add(
  school,
  school,
  "JNVST Class 6|Navodaya Class 9 selection|AISSEE Class 6|AISSEE Class 9",
  "Mathematics, Language, Reasoning",
  undefined,
  "school admission sainik navodaya",
);
add(
  school,
  school,
  "NMMS Class 8",
  "Mental ability, Mathematics, Science, Social studies",
  undefined,
  "NMMSS scholarship",
);
add(
  school,
  school,
  "IOQM|RMO|INMO",
  "Number theory, Geometry, Algebra, Combinatorics",
  undefined,
  "maths olympiad",
);
add(
  school,
  school,
  "Science Olympiad|English Olympiad|Cyber Olympiad",
  "Subject fundamentals, Reasoning, Challenge problems",
);
add(
  "Vocational",
  profession,
  "ITI trade theory|ITI trade practical|Apprenticeship assessment",
  "Trade concepts, Workshop calculations, Safety procedures, Practical tasks",
  undefined,
  "AITT NCVT craftsman skills",
);
add(
  "Vocational",
  profession,
  "Polytechnic semester exams",
  "Branch theory, Lab work, Applied maths, Project viva",
  undefined,
  "diploma technical education",
);
add(
  "Languages",
  profession,
  "IELTS|TOEFL|PTE Academic",
  "Reading, Listening, Speaking, Writing",
  undefined,
  "english proficiency",
);
add("Languages", profession, "DELF|Goethe Zertifikat|JLPT", "Vocabulary, Grammar, Reading, Listening");
add(college, pg, "GRE General Test", "Verbal reasoning, Quantitative reasoning, Analytical writing");
add(college, pg, "GMAT", "Quantitative reasoning, Verbal reasoning, Data insights");
add(
  college,
  ug,
  "SAT",
  "Information and ideas, Craft and structure, Expression of ideas, Standard English conventions, Algebra, Advanced math, Problem solving and data analysis, Geometry and trigonometry",
);
add(
  services,
  jobs,
  "ISRO Scientist Engineer|DRDO CEPTAM|BARC OCES",
  "Technical fundamentals, Applied questions, Numerical reasoning",
);
add(college, ug, "IMU CET", "Mathematics, Physics, English, Aptitude", undefined, "maritime merchant navy");
add(health, pg, "NIPER JEE", "Pharmaceutical sciences, Chemistry, Pharmacology");
add(health, ug, "AIIMS Allied Health Sciences", pcb, "AIIMS", "paramedical AIMS");
add(
  teach,
  profession,
  "State eligibility test",
  "Teaching aptitude, Research aptitude, Subject paper",
  undefined,
  "SET SLET assistant professor",
);
const boards = ["CBSE", "CISCE", "NIOS"];
for (let grade = 6; grade <= 12; grade++) {
  const topics =
    grade < 11
      ? "Mathematics, Science, Social science, English, Second language"
      : "Language, Core paper, Elective, Practical work";
  const tags = ["VI", "VII", "VIII", "IX", "X", "XI", "XII"][grade - 6];
  const alias =
    "Class " +
    grade +
    " Grade " +
    grade +
    " " +
    grade +
    "th " +
    tags +
    " school term half yearly annual final बोर्ड कक्षा " +
    grade;
  add(school, school, "Class " + grade + " school exams", topics, "Board directory", alias);
  for (const board of boards) {
    if (board === "NIOS" && grade !== 10 && grade !== 12) continue;
    const label =
      board === "CISCE" && grade === 10 ? "ICSE" : board === "CISCE" && grade === 12 ? "ISC" : board;
    add(
      school,
      school,
      label + " Class " + grade,
      topics,
      board === "CBSE" ? "CBSE" : "Board directory",
      board + " " + alias,
    );
  }
  if (grade >= 11) {
    add(
      school,
      school,
      "Class " + grade + " Science",
      pcm + ", Biology, English",
      "Board directory",
      alias + " PCM PCB",
    );
    add(
      school,
      school,
      "Class " + grade + " Commerce",
      "Accountancy, Business studies, Economics, English",
      "Board directory",
      alias,
    );
    add(
      school,
      school,
      "Class " + grade + " Humanities",
      "History, Political science, Geography, English",
      "Board directory",
      alias + " arts",
    );
  }
}

const states = {
  "Andhra Pradesh": "APPSC Group I|APPSC Group II",
  "Arunachal Pradesh": "APPSCCE",
  Assam: "APSC CCE",
  Bihar: "BPSC CCE",
  Chhattisgarh: "CGPSC State Service",
  Goa: "Goa PSC",
  Gujarat: "GPSC Civil Services",
  Haryana: "HPSC HCS",
  "Himachal Pradesh": "HPPSC HPAS",
  Jharkhand: "JPSC Civil Services",
  Karnataka: "KPSC KAS",
  Kerala: "Kerala PSC KAS",
  "Madhya Pradesh": "MPPSC State Service",
  Maharashtra: "MPSC Rajyaseva",
  Manipur: "Manipur PSC",
  Meghalaya: "Meghalaya PSC",
  Mizoram: "Mizoram Civil Services",
  Nagaland: "NPSC",
  Odisha: "OPSC OCS",
  Punjab: "PPSC Punjab PCS",
  Rajasthan: "RPSC RAS",
  Sikkim: "Sikkim PSC",
  "Tamil Nadu": "TNPSC Group I|TNPSC Group II|TNPSC Group IV",
  Telangana: "TGPSC Group I|TGPSC Group II",
  Tripura: "TPSC Civil Services",
  "Uttar Pradesh": "UPPSC PCS",
  Uttarakhand: "UKPSC PCS",
  "West Bengal": "WBPSC WBCS",
  "Jammu and Kashmir": "JKPSC CCE",
};
for (const [region, names] of Object.entries(states)) {
  add(
    govt,
    jobs,
    names,
    civil + ", " + region + " affairs",
    "State commissions",
    "state PSC PCS civil services public service commission prelims mains राज्य सेवा " +
      (region === "Telangana" ? "TSPSC" : ""),
    region,
  );
}
export const regions = [
  ...Object.keys(states),
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
].sort();

const localEntrances: Record<string, string> = {
  Maharashtra: "MHT CET",
  Karnataka: "KCET",
  "West Bengal": "WBJEE",
  Kerala: "KEAM",
  "Andhra Pradesh": "AP EAPCET",
  Telangana: "TG EAPCET",
  Gujarat: "GUJCET",
  Assam: "Assam CEE",
  Odisha: "OJEE",
  "Jammu and Kashmir": "JKCET",
};
for (const [region, name] of Object.entries(localEntrances))
  add(
    engineering,
    ug,
    name,
    pcm,
    undefined,
    "state entrance engineering" + (name.includes("EAPCET") ? " EAMCET" : ""),
    region,
  );
add(services, jobs, "DSSSB", reasoning, undefined, "Delhi subordinate services", "Delhi");
add(services, jobs, "UPSSSC PET", reasoning, undefined, "preliminary eligibility", "Uttar Pradesh");
add(services, jobs, "BSSC CGL", reasoning, undefined, "staff selection", "Bihar");
add(
  law,
  ug,
  "MAH LLB CET",
  "Legal aptitude, Reasoning, General knowledge, English",
  undefined,
  "law",
  "Maharashtra",
);
add(business, pg, "MAH MBA CET", reasoning, undefined, "MMS", "Maharashtra");
add(teach, profession, "REET", teaching, undefined, "teacher eligibility TET", "Rajasthan");
add(teach, profession, "HTET", teaching, undefined, "teacher eligibility TET", "Haryana");
add(teach, profession, "KTET", teaching, undefined, "teacher eligibility TET", "Kerala");
add(teach, profession, "TNTET", teaching, undefined, "teacher eligibility TET", "Tamil Nadu");
add(teach, profession, "MAHA TET", teaching, undefined, "teacher eligibility", "Maharashtra");
add(teach, profession, "WB TET", teaching, undefined, "teacher eligibility", "West Bengal");
add(teach, profession, "UPTET", teaching, undefined, "teacher eligibility", "Uttar Pradesh");
add(teach, profession, "Bihar STET", teaching, undefined, "secondary teacher eligibility", "Bihar");

// Discovery aliases only. Always check the learner's actual school affiliation.
const boardTerms: Record<string, string> = {
  "Andhra Pradesh": "BSEAP BIEAP",
  Assam: "ASSEB SEBA AHSEC",
  Bihar: "BSEB बिहार",
  Chhattisgarh: "CGBSE",
  Goa: "GBSHSE",
  Gujarat: "GSEB GSHSEB",
  Haryana: "HBSE BSEH",
  "Himachal Pradesh": "HPBOSE",
  "Jammu and Kashmir": "JKBOSE",
  Jharkhand: "JAC",
  Karnataka: "KSEAB PUC",
  Kerala: "DHSE",
  "Madhya Pradesh": "MPBSE MP",
  Maharashtra: "MSBSHSE",
  Manipur: "BOSEM COHSEM",
  Meghalaya: "MBOSE",
  Mizoram: "MBSE",
  Nagaland: "NBSE",
  Odisha: "BSE CHSE",
  Punjab: "PSEB",
  Rajasthan: "RBSE BSER",
  "Tamil Nadu": "TNDGE",
  Telangana: "BSE TGBIE",
  Tripura: "TBSE",
  "Uttar Pradesh": "UPMSP UP",
  Uttarakhand: "UBSE",
  "West Bengal": "WBBSE WBCHSE Madhyamik",
};
const grades = exams.filter((e) => !e.region && /^Class \d+ school exams$/.test(e.name));
// These are personal templates. A region is not necessarily a board or a commission.
for (const region of regions) {
  for (const base of grades) {
    exams.push({
      ...base,
      name: region + " · " + base.name,
      region,
      template: true,
      aliases: [
        base.aliases,
        "state board",
        boardTerms[region],
        base.name.startsWith("Class 10 ")
          ? "SSC SSLC matric"
          : base.name.startsWith("Class 12 ")
            ? "HSC intermediate"
            : "",
      ].join(" "),
    });
  }
  for (const [field, stage, name, topics, aliases] of [
    [services, jobs, "Police recruitment", reasoning + ", Local knowledge", "SI constable"],
    [
      services,
      jobs,
      "Local recruitment",
      reasoning + ", Regional language",
      "state government clerk patwari",
    ],
    [
      law,
      jobs,
      "Judicial services",
      "Civil law, Criminal law, Local acts, Legal writing",
      "PCS J judiciary judge",
    ],
    [teach, profession, "Teacher eligibility", teaching, "TET"],
    [college, ug, "Diploma entrance", pcm, "polytechnic"],
    [college, pg, "University entrance", "Core paper, Applied questions, Subject revision", "PG"],
  ])
    exams.push({
      name: region + " · " + name,
      stage,
      field,
      topics: topics.split(", "),
      region,
      template: true,
      aliases,
    });
}

for (const entry of exams) {
  const authority = sharedAuthorities[entry.name];
  if (authority) {
    entry.country = "INT";
    entry.institution = authority;
  }
}
exams.push(...domestic, ...worldTracks);
export const catalogue: readonly Exam[] = exams;
export const authorityOf = (exam: Exam) => exam.institution ?? exam.source ?? "";
export const stages = [school, ug, pg, phd, "Specialist", profession, jobs];
export const fields = Array.from(new Set([...exams.map((e) => e.field), "Academy"])).sort();

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.\s&()·/-]+/g, "");
}
function searchable(e: Exam) {
  const text = [
    e.name,
    e.field,
    e.stage,
    e.region,
    e.aliases,
    authorityOf(e),
    countryName(e.country ?? "IN"),
    e.stage === ug ? "UG" : e.stage === pg ? "PG" : "",
  ].join(" ");
  return { e, words: text.split(/\s+/).map(normalize), name: normalize(e.name) };
}
const index = exams.map(searchable);
export function findExams(
  query: string,
  field: string,
  stage: string,
  region: string,
  scope = "IN",
  institution = "",
) {
  const terms = query
    .toLowerCase()
    .replace(/ph\.?d\.?/g, "phd")
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);
  const matches = [...index, ...localTemplates(scope).map(searchable)]
    .filter(({ e, words, name }) => {
      if (e.country !== "INT" && !inArea(e.country ?? "IN", scope)) return false;
      if (institution && institution !== authorityOf(e)) return false;
      if ((field && e.field !== field) || (stage && e.stage !== stage) || (region && e.region !== region))
        return false;
      return terms.every((t) => words.some((w) => w.startsWith(t)) || name.startsWith(t));
    })
    .map((x) => x.e);
  // Put a mix of destinations on the first page of broader collections.
  const featured =
    scope === "WORLD"
      ? ["Gaokao", "SAT", "UCAT", "Abitur", "ENEM", "TOLC-I"]
      : scope === "EUROPE"
        ? ["EPSO reasoning tests", "Abitur", "Baccalauréat général", "TOLC-I", "UCAT", "PAU"]
        : scope === "US"
          ? ["SAT", "ACT"]
          : [];
  const rank = (e: Exam) => {
    const position = featured.indexOf(e.name);
    return position >= 0 ? position - featured.length : e.template ? 2 : e.country === "INT" ? 1 : 0;
  };
  return matches.sort((a, b) => rank(a) - rank(b));
}
