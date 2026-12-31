import type { Exam } from "./catalog";

export const domestic: Exam[] = [];
const finance = "Banking & finance",
  professional = "Professional",
  jobs = "Recruitment",
  legal = "Law";
function group(
  field: string,
  stage: string,
  names: string,
  topics: string,
  aliases: string,
  institution?: string,
  region?: string,
) {
  for (const name of names.split("|"))
    domestic.push({ name, field, stage, topics: topics.split(", "), aliases, institution, region });
}
group(
  finance,
  professional,
  "JAIIB",
  "Banking and the economy, Banking practice, Accounting and financial management, Retail banking and wealth management",
  "junior associate",
  "IIBF",
);
group(
  finance,
  professional,
  "CAIIB",
  "Advanced bank management, Bank financial management, Business and financial management, Banking law, Chosen elective",
  "certified associate",
  "IIBF",
);
group(
  finance,
  professional,
  "IIBF Diploma in Banking and Finance|IIBF Certified Credit Professional|IIBF AML and KYC",
  "Bank operations, Compliance, Financial analysis, Case studies",
  "DBF banking certification",
  "IIBF",
);
group(
  finance,
  jobs,
  "SBI SO|SBI CBO|SBI Apprentice",
  "Banking awareness, English, Quantitative skills, Professional knowledge",
  "state bank officer",
  "State Bank of India",
);
group(
  finance,
  jobs,
  "IBPS RRB Officer Scale I|IBPS RRB Officer Scale II|IBPS RRB Officer Scale III",
  "Reasoning, Data interpretation, Banking awareness, Language, Specialist knowledge",
  "regional rural banks PO",
  "IBPS",
);
group(
  finance,
  jobs,
  "IBPS SO IT Officer|IBPS SO Law Officer|IBPS SO Agriculture Field Officer|IBPS SO HR Officer|IBPS SO Marketing Officer|IBPS Rajbhasha Adhikari",
  "Reasoning, English, Professional knowledge, Role-specific practice",
  "specialist banking",
  "IBPS",
);
group(
  finance,
  jobs,
  "NABARD Development Assistant|NABARD Grade B|NHB Assistant Manager|EXIM Bank Management Trainee|IFSCA Grade A|PFRDA Grade A|SIDBI Grade B|RBI Grade B DEPR|RBI Grade B DSIM",
  "Economics, Quantitative analysis, Finance, Role-specific subjects, Written communication",
  "bank regulation officer",
);
group(
  finance,
  jobs,
  "Bank of Baroda recruitment|Canara Bank recruitment|Punjab National Bank recruitment|Bank of India recruitment|Union Bank of India recruitment|Indian Bank recruitment|Indian Overseas Bank recruitment|Bank of Maharashtra recruitment|Central Bank of India recruitment|UCO Bank recruitment|Punjab and Sind Bank recruitment",
  "Recruitment notice and role, Reasoning, Financial awareness, Specialist subjects, Interview preparation",
  "public sector bank PSB officer clerk apprenticeship",
);
group(
  finance,
  jobs,
  "LIC Assistant|GIC Assistant Manager|UIIC AO|NICL AO|OICL AO|NIACL Assistant|ESIC SSO|ECGC PO",
  "Reasoning, English, Quantitative aptitude, Insurance and finance, Professional knowledge",
  "insurance",
);
group(
  finance,
  professional,
  "NISM Series V-A|NISM Series VIII|NISM Series XV|NISM Series X-A|NISM Series X-B",
  "Market structure, Product knowledge, Risk, Regulations, Case studies",
  "mutual funds securities adviser derivatives analyst",
  "NISM",
);
group(
  finance,
  professional,
  "ICAI CA Self-Paced Modules",
  "Selected set, Accounting standards, Application practice",
  "SPOM chartered accountancy",
  "ICAI",
);
group(
  finance,
  professional,
  "ACET|IAI actuarial examinations",
  "Mathematics, Statistics, Financial modelling, Communication",
  "actuary actuarial science",
  "Institute of Actuaries of India",
);
group(
  finance,
  professional,
  "CFP certification",
  "Financial planning, Insurance, Retirement planning, Investments, Tax planning",
  "financial planner",
);
group(
  legal,
  professional,
  "Limited Insolvency Examination|Registered Valuer examination",
  "Relevant legislation, Professional standards, Case studies",
  "IBBI valuation insolvency",
  "IBBI",
);
group(
  legal,
  professional,
  "Patent Agent Examination",
  "Patent law, Drafting, Interpretation, Viva",
  "IP intellectual property",
);
group(
  legal,
  "Undergraduate",
  "SLAT|MH CET Law 3-year LLB|MH CET Law 5-year LLB|AP LAWCET|TS LAWCET|KLEE|PU BA LLB|BHU law via CUET|DU LLB via CUET PG",
  "Legal aptitude, Reasoning, Language, Current affairs",
  "law entrance lawyer",
);
group(
  legal,
  "Postgraduate",
  "AP PGLCET|TG PGLCET|CUET PG LLM",
  "Constitution, Jurisprudence, Criminal law, Contracts, Legal reasoning",
  "law entrance",
);
group(
  legal,
  jobs,
  "Supreme Court Law Clerk|Supreme Court Junior Court Assistant|High Court law clerk|Assistant Public Prosecutor|Legal Officer recruitment",
  "Constitution, Civil procedure, Criminal law, Drafting, Legal research",
  "court judiciary law",
);
group(
  "Judiciary",
  jobs,
  "Delhi Judicial Service",
  "General knowledge and language, Civil law I, Civil law II, Criminal law, Interview",
  "DJS civil judge PCS J न्यायपालिका",
  "Delhi High Court",
  "Delhi",
);
const bench: Record<string, string> = {
  "Uttar Pradesh": "UP PCS J",
  Bihar: "Bihar Judicial Service",
  Rajasthan: "Rajasthan Judicial Service",
  "Madhya Pradesh": "MP Civil Judge",
  Maharashtra: "Maharashtra Civil Judge JMFC",
  Haryana: "Haryana Civil Service Judicial Branch",
  Punjab: "Punjab Civil Service Judicial Branch",
  Gujarat: "Gujarat Civil Judge",
  Karnataka: "Karnataka Civil Judge",
  "Tamil Nadu": "Tamil Nadu Civil Judge",
  Kerala: "Kerala Judicial Service",
  "West Bengal": "West Bengal Judicial Service",
  Jharkhand: "Jharkhand Civil Judge",
  Chhattisgarh: "Chhattisgarh Civil Judge",
  Odisha: "Odisha Judicial Service",
  Assam: "Assam Judicial Service",
  Uttarakhand: "Uttarakhand Judicial Service",
  "Himachal Pradesh": "HP Judicial Service",
  Telangana: "Telangana Civil Judge",
  "Andhra Pradesh": "AP Civil Judge",
  "Jammu and Kashmir": "JK Civil Judge",
  Goa: "Goa Civil Judge",
  Manipur: "Manipur Judicial Service",
  Meghalaya: "Meghalaya Judicial Service",
  Mizoram: "Mizoram Judicial Service",
  Nagaland: "Nagaland Judicial Service",
  Sikkim: "Sikkim Judicial Service",
  Tripura: "Tripura Judicial Service",
  "Arunachal Pradesh": "Arunachal Pradesh Judicial Service",
};
for (const [region, name] of Object.entries(bench))
  group(
    "Judiciary",
    jobs,
    name,
    "Constitutional law, Civil law, Criminal law, Local statutes, Language and translation, Judgment writing",
    "civil judge PCS J state judiciary judicial services law न्यायपालिका",
    undefined,
    region,
  );
group(
  "Judiciary",
  jobs,
  "Delhi Higher Judicial Service",
  "General knowledge, Civil law, Criminal law, Judgment writing",
  "district judge DHJS law",
  "Delhi High Court",
  "Delhi",
);
group(
  "Professional",
  professional,
  "Allied health qualification|Pharmacy professional examination|Nursing registration examination|Dental registration examination",
  "Professional standards, Clinical practice, Ethics, Case scenarios",
  "health licensure",
);
group(
  "Professional",
  professional,
  "DGCA air navigation|DGCA aviation meteorology|DGCA air regulations|DGCA technical general",
  "Selected paper, Operational scenarios, Calculations, Practice questions",
  "pilot CPL aviation",
  "DGCA",
);
group(
  "Professional",
  professional,
  "AMIE Section A|AMIE Section B",
  "Engineering theory, Applied problems, Discipline paper",
  "engineering qualification",
);
group(
  "Professional",
  professional,
  "FMGE",
  "Preclinical sciences, Paraclinical sciences, Clinical practice",
  "foreign medical graduate screening",
  "NBEMS",
);
group(
  "Engineering",
  "Postgraduate",
  "GATE CS",
  "Engineering mathematics, Digital logic, Computer architecture, Programming and data structures, Algorithms, Computation theory, Compilers, Operating systems, Databases, Networks, General aptitude",
  "computer science CSE PSU",
  "GATE",
);
const papers: Record<string, string> = {
  ME: "Mechanics, Thermodynamics, Manufacturing, Machine design",
  CE: "Structures, Geotechnical engineering, Water resources, Transportation",
  EE: "Circuits, Machines, Power systems, Control systems",
  EC: "Networks, Electronic devices, Digital circuits, Communications",
  IN: "Measurement, Sensors, Circuits, Control",
  CH: "Transport phenomena, Thermodynamics, Reaction engineering, Process control",
  DA: "Statistics, Linear algebra, Programming, Machine learning, Artificial intelligence",
  PI: "Manufacturing, Quality, Operations research",
  MT: "Physical metallurgy, Materials, Extractive metallurgy",
  MN: "Mine planning, Mechanics, Ventilation",
  PE: "Drilling, Reservoir engineering, Production",
  XE: "Engineering mathematics, Chosen section one, Chosen section two",
  BT: "Biochemistry, Genetics, Bioprocess engineering",
  XL: "Chemistry, Chosen life sciences sections",
  AE: "Aerodynamics, Propulsion, Structures",
  AG: "Farm machinery, Soil and water, Agricultural processing",
  AR: "Architecture, Planning, Selected section",
  BM: "Bioinstrumentation, Imaging, Biomedical systems",
  CY: "Physical chemistry, Organic chemistry, Inorganic chemistry",
  ES: "Water quality, Pollution, Environmental management",
  EY: "Ecology, Evolution, Behaviour",
  GE: "Surveying, Geospatial data, Selected section",
  GG: "Earth science, Chosen geology or geophysics section",
  MA: "Algebra, Analysis, Differential equations",
  NM: "Hydrostatics, Ship design, Marine engineering",
  PH: "Mechanics, Electromagnetism, Quantum mechanics",
  ST: "Probability, Statistical inference, Regression",
  RA: "Robotics, Kinematics, Sensors, Control and automation",
  TF: "Fibres, Yarn, Fabric production",
  XH: "Reasoning and comprehension, Chosen humanities section",
};
for (const [code, areas] of Object.entries(papers))
  group(
    "Engineering",
    "Postgraduate",
    "GATE " + code,
    "General aptitude, " + areas,
    "graduate aptitude PSU " + areas + (code === "TF" ? " Textile Engineering XE9" : ""),
    "GATE",
  );
// Historical GATE users. Employment channels vary by role and year.
const employers = {
  AAI: "Airports Authority of India",
  BHEL: "Bharat Heavy Electricals",
  BSNL: "Bharat Sanchar Nigam",
  CIL: "Coal India",
  CRIS: "Centre for Railway Information Systems",
  CVPPL: "Chenab Valley Power Projects",
  DVC: "Damodar Valley Corporation",
  ECIL: "Electronics Corporation of India",
  EIL: "Engineers India",
  GAIL: "Gas Authority of India",
  HAL: "Hindustan Aeronautics",
  IOCL: "Indian Oil",
  MDSL: "Mazagon Dock",
  NALCO: "National Aluminium",
  NHAI: "National Highways Authority of India",
  NLCIL: "NLC India",
  NMDC: "National Mineral Development Corporation",
  NPCIL: "Nuclear Power Corporation of India",
  NTPC: "National Thermal Power Corporation",
  OPGC: "Odisha Power Generation Corporation",
  ONGC: "Oil and Natural Gas Corporation",
  POWERGRID: "Power Grid Corporation PGCIL",
  "GRID-INDIA": "Grid Controller of India POSOCO",
  RINL: "Rashtriya Ispat Nigam",
  SAIL: "Steel Authority of India",
};
for (const [short, full] of Object.entries(employers))
  group(
    "PSU recruitment",
    jobs,
    short + " · GATE route",
    "Check discipline and notice, Selected GATE paper, Technical problems, Project discussion, Interview practice",
    "PSU public sector engineering trainee " + full,
    short,
  );
group(
  "PSU recruitment",
  jobs,
  "BEL recruitment|HPCL recruitment|BPCL recruitment|OIL India recruitment|BEML recruitment|NBCC recruitment|REC recruitment|PFC recruitment|RITES recruitment|IRCON recruitment|RailTel recruitment|SJVN recruitment|NHPC recruitment|Cochin Shipyard recruitment|MIDHANI recruitment|Balmer Lawrie recruitment|HURL recruitment|NFL recruitment|RCF recruitment|MECON recruitment",
  "Check the employer notice, Discipline fundamentals, Technical exercises, General aptitude, Interview practice",
  "PSU public sector jobs engineer management trainee",
);
group(
  "PSU recruitment",
  jobs,
  "PSU finance and accounts|PSU human resources|PSU legal officer|PSU diploma trainee|PSU apprenticeship",
  "Role requirements, Professional knowledge, Applied problems, Interview preparation",
  "PSU public sector non technical CA CMA HR law ITI",
);
