// Reviewed against publisher material in January 2027. Scope describes the linked material,
// not a promise that a later notification will follow the same scheme.
export type SourceKind = "Syllabus" | "Exam guide" | "Authority directory" | "Selection needed";
export type SourceReview = {
  kind: SourceKind;
  label: string;
  url?: string;
  note?: string;
  units?: string[];
  sections?: { label: string; url: string }[];
};
const records = new Map<string, SourceReview>();
function add(names: string[], entry: SourceReview) {
  for (const name of names) {
    if (records.has(name)) throw Error("Repeated syllabus review for " + name);
    records.set(name, entry);
  }
}
export const reviewedMaterial = (name: string) => records.get(name);

add(["ACCA"], {
  kind: "Syllabus",
  label: "ACCA · exam support and syllabus guides",
  note: "Choose the paper and the period covering the exam date. Check the applicable tax or law variant.",
  url: "https://www.accaglobal.com/gb/en/student/exam-support-resources.html",
});
add(["ACET"], {
  kind: "Exam guide",
  label: "Institute of Actuaries of India · ACET test guide",
  url: "https://actuariesindia.org/acet",
});
add(["ACSEE"], {
  kind: "Exam guide",
  label: "Tanzania NECTA · ACSEE subjects and format",
  url: "https://necta.go.tz/pages/acsee",
});
add(["AEEE"], {
  kind: "Authority directory",
  label: "Amrita · AEEE 2027",
  note: "Use the BTech admission page to locate the exam bulletin and any syllabus updates.",
  url: "https://aeee.amrita.edu/?p=27",
});
add(["AIAPGET"], {
  kind: "Authority directory",
  label: "NTA · AIAPGET bulletins",
  note: "Read the bulletin for your system of medicine and intake.",
  url: "https://exams.nta.nic.in/aiapget/",
});
add(["AIIMS BSc Nursing", "AIIMS MSc Nursing", "AIIMS Allied Health Sciences"], {
  kind: "Authority directory",
  label: "AIIMS · academic courses",
  note: "Find the current BSc, MSc or allied health prospectus. Match its course title and session before choosing units.",
  url: "https://www.aiimsexams.ac.in/info/Course.html",
});
add(["AIIMS NORCET"], {
  kind: "Authority directory",
  label: "AIIMS · recruitments",
  note: "Choose your NORCET notice and check the preliminary and main stages separately.",
  url: "https://www.aiimsexams.ac.in/",
});
add(["AILET PG"], {
  kind: "Syllabus",
  label: "NLU Delhi · AILET 2027 LLM",
  note: "The postgraduate paper assesses branches of law. Use the LLM scheme for subject scope and marking.",
  url: "https://nationallawuniversitydelhi.in/llm/exam-details.html",
});
add(["AILET UG"], {
  kind: "Syllabus",
  label: "NLU Delhi · AILET 2027 BA LLB",
  note: "Use the undergraduate distribution when planning practice. Check the current tie-breaking and marking rules separately.",
  units: ["English comprehension", "Current affairs and general knowledge", "Logical reasoning"],
  url: "https://nationallawuniversitydelhi.in/ballb/exam-details.html",
});
add(["AMIE Section A", "AMIE Section B"], {
  kind: "Authority directory",
  label: "Institution of Engineers · Sections A and B",
  note: "Identify the applicable section, registration category and branch. Confirm the current scheme for exemptions and practical work.",
  url: "https://www.ieindia.org/web/education-cpd",
});
add(["AP Civil Judge"], {
  kind: "Exam guide",
  label: "Andhra Pradesh High Court · junior civil judge recruitment",
  url: "https://aphc.gov.in/docs/notification_1793977011_0.pdf",
});
add(["APPSC Group I", "APPSC Group II"], {
  kind: "Authority directory",
  label: "Andhra Pradesh PSC · group syllabi",
  note: "Choose Group I or II and check the preliminary and main sections separately.",
  url: "https://psc.ap.gov.in/Default.aspx",
});
add(["APSC CCE"], {
  kind: "Authority directory",
  label: "Assam PSC · examination notices",
  url: "https://apsc.nic.in/",
});
add(["Agniveervayu"], {
  kind: "Authority directory",
  label: "Central Airmen Selection Board · Agniveervayu",
  url: "https://iafrecruitment.edcil.co.in/agniveervayu/",
});
add(["Allied health qualification"], {
  kind: "Selection needed",
  label: "Health ministry · allied health programmes",
  note: "Select the recognised profession and awarding institution before consulting its competency-based curriculum.",
  url: "https://mohfw.gov.in/",
});
add(["Apprenticeship assessment"], {
  kind: "Syllabus",
  label: "DGT · designated apprenticeship trade syllabi",
  note: "Choose the designated trade before opening its curriculum. Check the practical assessment requirements.",
  url: "https://dgt.gov.in/en/apprentices-syllabus",
});
add(["Army Agniveer CEE"], {
  kind: "Authority directory",
  label: "Indian Army · recruitment",
  note: "Select the trade and recruiting office, then check the common entrance exam notice and sample paper.",
  url: "https://joinindianarmy.nic.in/",
});
add(["Assam CEE"], {
  kind: "Exam guide",
  label: "ASTU · CEE 2027 public notice",
  note: "Check the information brochure for the complete subject breakdown and later corrections.",
  url: "https://astu.ac.in/wp-content/uploads/CEE-2027-PUBLIC-NOTICE.pdf",
});
add(["BARC OCES"], {
  kind: "Exam guide",
  label: "BARC · OCES and DGFS brochure",
  note: "Read the online examination section for your engineering or science discipline and check the current cycle.",
  url: "https://www.barc.gov.in/careers/barc_ts_OCES_DGFS_brochure.pdf",
});
add(["BCS Bangladesh"], {
  kind: "Exam guide",
  label: "Bangladesh PSC · BCS examination scheme",
  url: "https://bpsc.gov.bd/pages/static-pages/691997b3933eb65569dde2bf",
});
add(["BEL recruitment"], {
  kind: "Authority directory",
  label: "BEL · job notifications",
  url: "https://bel-india.in/job-notifications/?page_num=2",
});
add(["BEML recruitment"], {
  kind: "Authority directory",
  label: "BEML · careers",
  url: "https://www.bemlindia.in/Careers/",
});
add(["BITSAT"], {
  kind: "Syllabus",
  label: "BITS Pilani · BITSAT 2027 syllabus",
  note: "Check the subject combination for your intended degree before preparing the final section.",
  units: [
    "Physics and chemistry",
    "English proficiency and logical reasoning",
    "Mathematics or biology as applicable",
  ],
  url: "https://www.bitsadmission.com/FD/downloads/BITSAT_Syllabus_2027.pdf?26012026=",
});
add(["BPCL recruitment"], {
  kind: "Authority directory",
  label: "BPCL · job openings",
  url: "https://www.bharatpetroleum.in/careers/job-openings.aspx",
});
add(["BSSC CGL"], {
  kind: "Exam guide",
  label: "Bihar SSC · fourth graduate level examination 05/25",
  url: "https://bssc.bihar.gov.in/Advertisement/0525_ADVT.pdf",
  note: "Check the stage and qualifying requirements in this advertisement. Confirm any separate mains notice before choosing papers.",
});
add(["Bacalaureat"], {
  kind: "Exam guide",
  label: "Romanian education authority · BAC 2027 papers",
  url: "https://www.isj.tm.edu.ro/public/data_files/media/BAC%202027/202612101631-Programe%20de%20examen%20BAC%202027.pdf",
});
add(["Bacalaureat Moldova"], {
  kind: "Exam guide",
  label: "ANCE · 2027 examination calendar and subject choices",
  note: "Direct access may be restricted. Find the ANCE programmes for the national Bacalaureat. Match the subject, profile and language of instruction to your school registration.",
  url: "https://www.ance.gov.md/sites/default/files/ordinul_mec_2051_din_08.10.2026_orar_examene_sesiunea_27.pdf",
});
add(["Baccalauréat Algeria"], {
  kind: "Syllabus",
  label: "Education ministry · archived 3AS mathematics programme",
  note: "Direct access may be restricted. Use the maths, technical maths or experimental sciences column for your stream. Check the current annual progression with your school.",
  url: "https://education.gov.dz/wp-content/uploads/2015/04/Maths-M-T.M-S-.pdf",
  units: ["Final-year mathematics", "Statistics and probability"],
  sections: [
    {
      label: "Ministry · philosophy for experimental sciences and mathematics",
      url: "https://education.gov.dz/wp-content/uploads/2015/04/3-AS-M-SE-philo.pdf",
    },
  ],
});
add(["Baccalauréat Morocco"], {
  kind: "Exam guide",
  label: "Morocco · 2027 baccalaureate paper-setting circular",
  url: "https://pw.men.gov.ma/sites/default/files/2026-10/%D9%85%D8%B0%D9%83%D8%B1%D8%A9%20%D8%B1%D9%82%D9%85%20090-26.pdf",
  note: "Direct access may be restricted. This circular describes how exam papers are prepared. Find the final reference framework for your stream and subject in the ministry notices.",
  sections: [{ label: "Ministry · examination circulars", url: "https://pw.men.gov.ma/index.php/fr/notes" }],
});
add(["Baccalauréat Tunisia"], {
  kind: "Syllabus",
  label: "Edunet · archived secondary life and earth sciences programme",
  note: "Direct access may be restricted. Find the fourth-year programme for your section. Compare the 2009 programme with the current ministry adjustments before planning.",
  url: "https://www.edunet.tn/ressources/pedagogie/programmes/sciences/sciences%20de%20la%20vie%20et%20de%20la%20terre/program_svt2009.pdf",
  units: ["Experimental sciences section", "Mathematics section", "Letters section"],
});
add(["Balmer Lawrie recruitment"], {
  kind: "Authority directory",
  label: "Balmer Lawrie · current openings",
  url: "https://www.balmerlawrie.com/hi/careers/current-openings",
});
add(["Bank of Baroda recruitment"], {
  kind: "Authority directory",
  label: "Bank of Baroda · current opportunities",
  url: "https://bankofbaroda.bank.in/career/current-opportunities",
});
add(["Bank of India recruitment"], {
  kind: "Exam guide",
  label: "Bank of India · Credit Officers 2026–27/01",
  url: "https://bankofindia.bank.in/documents/20121/28761619/Final-Notice_Credit-Officers-2026_202701_date_01-06-2026.pdf",
  note: "Direct access may be restricted. Use the online test table for English and professional knowledge. Other recruitment projects can use different tests.",
});
add(["Bank of Maharashtra recruitment"], {
  kind: "Authority directory",
  label: "Bank of Maharashtra · current openings",
  url: "https://bankofmaharashtra.bank.in/current-openings",
});
add(["Bihar STET"], {
  kind: "Authority directory",
  label: "Bihar School Examination Board · STET notices",
  url: "https://biharboardonline.com/about-us.html",
});
add(["CAT"], {
  kind: "Authority directory",
  label: "IIM · CAT portal",
  note: "Check the current information bulletin and official mock for the section format. A coaching topic list is not a prescribed chapter syllabus.",
  url: "https://iimcat.ac.in/",
});
add(["CBSE Class 6", "CBSE Class 7", "CBSE Class 8"], {
  kind: "Authority directory",
  label: "NCERT · school syllabi",
  note: "Choose the class and subject. Check the school’s current textbook edition and term plan for assessed chapters.",
  url: "https://ncert.nic.in/syllabus.php",
});
add(["CFP certification"], {
  kind: "Authority directory",
  label: "FPSB India · certification programme",
  url: "https://india.fpsb.org/",
});
add(["CGPSC State Service"], {
  kind: "Authority directory",
  label: "Chhattisgarh PSC · state service notices",
  url: "https://psc.cg.gov.in/",
});
add(["CISCE Class 11", "ISC Class 12"], {
  kind: "Syllabus",
  label: "CISCE · ISC regulations and syllabuses",
  note: "Select your certificate year and subjects. Check the Class XI and XII sections separately.",
  url: "https://cisce.org/regulations-and-syllabuses-isc/",
});
add(["CISCE Class 6", "CISCE Class 7", "CISCE Class 8"], {
  kind: "Selection needed",
  label: "Education boards · CISCE upper primary",
  note: "Match the class and subject, then confirm the term coverage with the school.",
  url: "https://boardresults.education.gov.in/educational-boards",
});
add(["CISCE Class 9", "ICSE Class 10"], {
  kind: "Syllabus",
  label: "CISCE · ICSE regulations and syllabuses",
  note: "Choose the certificate examination year, then the subject and class. Check the separate practical or internal assessment section.",
  url: "https://cisce.org/regulations-and-syllabuses-icse/",
});
add(["CMAT"], {
  kind: "Exam guide",
  label: "NTA · CMAT overview",
  note: "Use the current bulletin for the test pattern and the sections covered.",
  url: "https://cmat.nta.nic.in/about-cmat/",
});
add(["CSEET"], {
  kind: "Authority directory",
  label: "ICSI · CSEET information",
  note: "Choose the restructured syllabus for examinations from June 2026.",
  url: "https://www.icsi.edu/student_rpn/cseet/",
});
add(["CSS Pakistan"], {
  kind: "Syllabus",
  label: "FPSC · CSS revised scheme from 2016",
  note: "Direct access may be restricted. Find Syllabus for CE-2016 and onwards under CSS Syllabi on the FPSC website. Check the current notice and group restrictions before selecting optional subjects.",
  units: [
    "Essay and English comprehension",
    "General science and reasoning",
    "Current affairs and Pakistan affairs",
    "Religious studies or comparative religion where applicable",
    "Optional papers by group",
  ],
  url: "https://fpsc.gov.pk/uploads/syllabus/1767002683737_Syllabus-for-CE-2016-and-onwards.pdf",
});
add(["Canadian DAT"], {
  kind: "Exam guide",
  label: "Canadian Dental Association · DAT candidate guide",
  url: "https://media.cda-adc.ca/legacy-assets/_files/becoming/dat/documents/DAT_Candidate_Guide.pdf",
});
add(["Canara Bank recruitment"], {
  kind: "Authority directory",
  label: "Canara Bank · recruitment",
  url: "https://www.canarabank.bank.in/pages/Recruitment",
});
add(["Central Bank of India recruitment"], {
  kind: "Exam guide",
  label: "Central Bank of India · 2026 specialist recruitment",
  note: "Direct access may be restricted. Choose the position, scale and recruitment year on the Central Bank of India recruitment page. Check the examination structure and qualifying sections.",
  url: "https://centralbankofindia.co.in/sites/default/files/2026-02/Notification_Recruitment_Specialist.pdf",
});
add(["Centralised Testing"], {
  kind: "Authority directory",
  label: "Belarus · testing institute",
  url: "https://rikc.by/",
});
add(["Centralizētie eksāmeni"], {
  kind: "Syllabus",
  label: "Latvia · state assessment programmes 2026",
  url: "https://www.viaa.gov.lv/lv/jaunums/publicetas-2026-gada-valsts-parbaudes-darbu-programmas",
});
add(
  [
    "Class 11 Science",
    "Class 11 Commerce",
    "Class 11 Humanities",
    "Class 12 Science",
    "Class 12 Commerce",
    "Class 12 Humanities",
  ],
  {
    kind: "Selection needed",
    label: "Ministry of Education · school board directory",
    note: "A stream name alone does not identify the papers. Select the board, year, compulsory subjects and electives, including any practical assessment.",
    url: "https://boardresults.education.gov.in/educational-boards",
  },
);
add(
  [
    "Class 6 school exams",
    "Class 7 school exams",
    "Class 8 school exams",
    "Class 9 school exams",
    "Class 10 school exams",
    "Class 11 school exams",
    "Class 12 school exams",
  ],
  {
    kind: "Selection needed",
    label: "Ministry of Education · school board directory",
    note: "Select your school board and academic year. For an internal assessment, ask the school which units are included this term.",
    url: "https://boardresults.education.gov.in/educational-boards",
  },
);
add(["Cochin Shipyard recruitment"], {
  kind: "Authority directory",
  label: "Cochin Shipyard · careers by location",
  url: "https://cochinshipyard.in/career/career_locations/4.",
});
add(["Concours CPGE scientifiques"], {
  kind: "Authority directory",
  label: "French higher education ministry · CPGE streams",
  url: "https://www.enseignementsup-recherche.gouv.fr/fr/classes-preparatoires-aux-grandes-ecoles-cpge-46496",
});
add(["Concours INSP"], {
  kind: "Exam guide",
  label: "INSP · external competition short answers",
  note: "This resource covers one written task. Select the correct competition route before checking its other papers.",
  url: "https://www.insp.gouv.fr/files/files/concours/ressources-utiles/sujets-meilleurs-copies/sujets-2026/voie-generale/voie_generale_concours_externe_2026_questions_a_reponses_courtes.pdf",
});
add(["Cyber Olympiad"], {
  kind: "Syllabus",
  label: "SOF · computer science olympiad",
  note: "Check whether you are sitting the SOF competition and select the syllabus for your class.",
  url: "https://sofworld.org/sof-international-computer-science-olympiad-syllabus",
});
add(["DGCA air navigation", "DGCA aviation meteorology", "DGCA air regulations", "DGCA technical general"], {
  kind: "Exam guide",
  label: "DGCA · flight crew study material by licence and paper",
  url: "https://pariksha.dgca.gov.in/PDFViewer.jsp?pdf=C9FAE7D86796081D3AA68DC41AF53315",
  note: "Find your PPL, CPL or ATPL subject and check its scope against the applicable Civil Aviation Requirements. The reading list is supplementary.",
  sections: [{ label: "DGCA · Pariksha flight crew portal", url: "https://pariksha.dgca.gov.in/" }],
});
add(["DRDO CEPTAM"], {
  kind: "Syllabus",
  label: "DRDO · CEPTAM 11 STA-B Tier II syllabus",
  url: "https://www.drdo.gov.in/drdo/sites/default/files/vacancy/CEPTAM_11_T2_Syllabus.pdf",
  note: "Select your discipline in the Senior Technical Assistant B table. For Technician A or a different tier, use the separate notice.",
  sections: [
    {
      label: "DRDO · CEPTAM 11 notices by post",
      url: "https://drdo.gov.in/drdo/en/offerings/vacancies/ceptam-11-advertisement-post-sta-b-and-technician",
    },
  ],
});
add(["DSSSB"], {
  kind: "Syllabus",
  label: "DSSSB · syllabi by post code",
  note: "Match the post code and year exactly. Different jobs have different technical requirements.",
  url: "https://dsssb.delhi.gov.in/doit/tab-content/indicative-syllabus",
});
add(["DZI Bulgaria"], {
  kind: "Syllabus",
  label: "Bulgaria · general education exam programmes, January 2026 revision",
  url: "https://www.mon.bg/nfs/2026/01/nrdb5-2015_oop_izm012026_30012026.pdf",
  note: "Direct access may be restricted. See Annex 22 for Bulgarian language and literature. Profiled courses have separate requirements. Check the programme for the level you studied.",
  sections: [
    {
      label: "Ministry · 2026 DZI papers by subject",
      url: "https://www.mon.bg/obshto-obrazovanie/darzhavni-zrelostni-izpiti-dzi/izpitni-materiali-za-dzi-po-godini/izpitni-materiali-za-dzi-2026-g",
    },
  ],
});
add(["Delhi Higher Judicial Service"], {
  kind: "Exam guide",
  label: "Delhi High Court · higher judicial service rules February 2026",
  url: "https://delhihighcourt.nic.in/files/2026-03/notifications-and-practice-directions/dhjs_rules_as_on_19.2.2026.pdf",
});
add(["Dental registration examination"], {
  kind: "Exam guide",
  label: "NBEMS · FDST 2023 for BDS graduates",
  url: "https://natboard.edu.in/viewUpload?xyz=dlcxTmQ2bmF4V1FlMDFsRURLbjJvQT09",
  note: "For foreign dental graduates taking the BDS screening test, see the subject and mark distribution in the bulletin. Check for later changes. Registration routes vary by qualification.",
  sections: [
    {
      label: "Dental Council · BDS course regulations, 2007",
      url: "https://dciindia.gov.in/Rule_Regulation/Revised_BDS_Course_Regulation_2007.pdf",
    },
  ],
});
add(["Diplôme de fin d’études secondaires"], {
  kind: "Exam guide",
  label: "Luxembourg · secondary leaving examination",
  url: "https://men.public.lu/fr/systeme-educatif/secondaire/examen-fin-etudes.html",
});
add(["ECGC PO"], {
  kind: "Exam guide",
  label: "ECGC · probationary officer handout 2026",
  url: "https://main.ecgc.in/wp-content/themes/pcwebecgc/images/pcECGPagePDF/careerwithecgc/Information%20Handout%20%28Hindi%29%20for%20Recruitment%20of%20PO%202026.pdf",
});
add(["ESIC SSO"], {
  kind: "Authority directory",
  label: "ESIC · recruitment notices",
  note: "Check that your SSO notice is for direct recruitment. Departmental promotion tests have different requirements.",
  url: "https://www.esic.gov.in/recruitments",
});
add(["EXIM Bank Management Trainee"], {
  kind: "Syllabus",
  label: "EXIM Bank · management trainee banking operations",
  note: "Use the banking operations syllabus for this stream only.",
  units: ["Financial management", "Foreign exchange markets", "Banking operations"],
  url: "https://www.eximbankindia.in/themes/custom/exim/pdf/careers/SYLLABUS-Recruitment-of-Management-Trainees.pdf",
});
add(["Eksamen i videregående"], {
  kind: "Authority directory",
  label: "Norwegian Directorate · course curricula",
  url: "https://www.udir.no/laring-og-trivsel/lareplanverket/",
});
add(["English Olympiad"], {
  kind: "Syllabus",
  label: "SOF · English Olympiad syllabi",
  note: "Select your class on the organiser’s site. This source applies only to the SOF competition.",
  url: "https://sofworld.org/sof-international-english-olympiad-syllabus",
});
add(["Esame di maturità"], {
  kind: "Exam guide",
  label: "MIM · Liceo scientifico LI02, 2025–26",
  note: "For the LI02 pathway, compare the written subjects below with your own school code and the ministry’s annual subject list.",
  url: "https://visualizzamaterieesame.static.istruzione.it/pdf/LI02.pdf",
  units: ["First written paper · Italian language and literature", "Second written paper · mathematics"],
});
add(["Ethiopian university entrance"], {
  kind: "Exam guide",
  label: "Ministry of Education · grades 11–12 curriculum framework",
  note: "Use table 3 to identify the stream subjects. The framework covers school courses. Check the entrance examination notice separately.",
  url: "https://moe.gov.et/resources/files/20/download",
  units: [
    "Natural sciences · biology, chemistry, physics and technical drawing",
    "Social sciences · geography, history and economics",
  ],
});
add(["Exames Finais Nacionais"], {
  kind: "Exam guide",
  label: "IAVE · national examinations 2026",
  note: "Use the discipline code to find the applicable subject information sheet.",
  url: "https://iave.pt/wp-content/uploads/2025/11/IP-Geral-2026-1.pdf",
});
add(["FUVEST"], {
  kind: "Exam guide",
  label: "FUVEST · USP 2027 entrance test",
  url: "https://www.fuvest.br/vestibular-da-usp/",
});
add(["Fine arts entrance", "Performing arts audition"], {
  kind: "Selection needed",
  label: "UGC · higher education",
  note: "Choose the institution and discipline first. Request the current portfolio, audition or practical brief and its evaluation criteria.",
  url: "https://www.ugc.gov.in/",
});
add(["GIC Assistant Manager"], {
  kind: "Exam guide",
  label: "GIC · scale I exam handout",
  note: "Select the generalist or relevant specialist stream and confirm it against the latest advertisement.",
  url: "https://www.gicre.in/images/pdf/gic-officers-scale-I.pdf",
});
add(["GPSC Civil Services"], {
  kind: "Authority directory",
  label: "Gujarat PSC · civil service notices",
  url: "https://gpsc.gujarat.gov.in/",
});
add(["GSAT Taiwan"], {
  kind: "Exam guide",
  label: "Taiwan CEEC · GSAT assessment scope",
  url: "https://www.ceec.edu.tw/files/file_pool/1/0J270538336747148935/111%E5%AD%B8%E5%B9%B4%E5%BA%A6%E8%B5%B7%E9%81%A9%E7%94%A8%E5%AD%B8%E6%B8%AC%E8%80%83%E8%A9%A6%E8%AA%AA%E6%98%8E%E7%B8%BD%E8%AA%AA%E6%98%8E%28%E5%AE%9A%E7%A8%BF%29.pdf",
});
add(["Goa PSC"], {
  kind: "Syllabus",
  label: "Goa PSC · junior scale officer screening syllabus",
  url: "https://gpsc.goa.gov.in/wp-content/uploads/2024/04/1_SYLLABUS_JSO_CBRT.pdf",
});
add(["Gujarat Civil Judge"], {
  kind: "Exam guide",
  label: "Gujarat High Court · civil judge recruitment 2025",
  url: "https://gujarathighcourt.nic.in/hccms/sites/default/files/Recruitment_files/999_999_2025_1_30_567.pdf",
});
add(["Guokao"], {
  kind: "Exam guide",
  label: "China · national civil service 2027 notice",
  note: "Choose the post category before checking the common papers and any specialist examination.",
  url: "https://shanghai.chinatax.gov.cn/xxgk/rsxx/202610/t481763.html",
});
add(["HP Judicial Service"], {
  kind: "Syllabus",
  label: "HPPSC · Civil Judge syllabus regulations, amended to July 2016",
  url: "https://www.hppsc.hp.gov.in/hppsc1/WriteReadData/LINKS/Himachal%20Pradesh%20Judicial%20Service%20Rules2004%20as%20amended%20upto%20140620164fd335ce-806f-480a-a025-ebb270938e12.pdf",
  note: "Direct access may be restricted. Find the direct recruitment section for Civil Judges. Verify the current advertisement and changes to the applicable laws before using these regulations.",
});
add(["HPCL recruitment"], {
  kind: "Authority directory",
  label: "HPCL · job openings",
  url: "https://www.hindustanpetroleum.com/job-openings",
});
add(["HPPSC HPAS"], {
  kind: "Syllabus",
  label: "HPPSC · administrative service syllabus",
  note: "Check the HPAS examination stage and any later changes on the commission’s website.",
  url: "https://hppsc.hp.gov.in/CommonControls/CMSFileView?qs=oeMK915q2HkdpWSZ%2B0aaIFmLDoF0cTjGvKykbXugJ5GFUtB47X3D4jSDO5YBpzd3CZYrp6nQwYl6xEeZgDZq6lr0giksBrgcRVK%2BRVziB0c%3D",
});
add(["HPSC HCS"], {
  kind: "Authority directory",
  label: "Haryana PSC · HCS notifications",
  url: "https://hpsc.gov.in/",
});
add(["HTET"], {
  kind: "Authority directory",
  label: "Haryana school board · HTET notices",
  url: "https://bseh.org.in/",
});
add(["HURL recruitment"], {
  kind: "Authority directory",
  label: "HURL · recruitment",
  url: "https://hurl.net.in/careers/",
});
add(["Haryana Civil Service Judicial Branch"], {
  kind: "Exam guide",
  label: "Punjab and Haryana High Court · judicial branch rules for Haryana",
  url: "https://highcourtchd.gov.in/sub_pages/common_upload/RulesOrders/JudicialServicesRules/PCSE%20%28JUDICIAL%20BRANCH%29%20RULES%20%28As%20applicable%20to%20Haryana%29.pdf",
});
add(["High Court law clerk", "Assistant Public Prosecutor", "Legal Officer recruitment"], {
  kind: "Selection needed",
  label: "Department of Justice · high court directory",
  note: "Name the recruiting authority first. Match the post, jurisdiction and service rules. For prosecutor or legal officer recruitment, check whether a state commission or employer runs the exam.",
  url: "https://doj.gov.in/high-courts/",
});
add(["High School Graduation Examination"], {
  kind: "Exam guide",
  label: "Vietnam · graduation examination format from 2025",
  url: "https://vqa.moet.gov.vn/vi/news/thong-bao/cau-truc-dinh-dang-de-thi-tot-nghiep-thpt-tu-nam-2025-74.html",
});
add(["Högskoleprovet"], {
  kind: "Exam guide",
  label: "UHR · October 2026 Högskoleprovet papers and keys",
  url: "https://www.studera.nu/hogskoleprov/resultat/resultat/senaste/",
  note: "Direct access may be restricted. Use the quantitative and verbal papers to check the test format and review the answers. Look for the latest sitting on Studera.",
  sections: [
    {
      label: "October 2026 · quantitative paper",
      url: "https://prod.studera.nu/globalassets/05-hogskoleprovet/hp-2026-10-18/provpass-1-kvant.pdf",
    },
    {
      label: "October 2026 · verbal paper",
      url: "https://www.studera.nu/globalassets/05-hogskoleprovet/hp-2026-10-18/provpass-2-verb-utan-elf.pdf",
    },
  ],
});
add(["IAI actuarial examinations"], {
  kind: "Syllabus",
  label: "Institute of Actuaries of India · syllabus by subject",
  note: "Select the current exam diet and paper code before choosing study units.",
  url: "https://actuariesindia.org/syllabus-overview",
});
add(["IFSCA Grade A"], {
  kind: "Syllabus",
  label: "IFSCA · Grade A 2025 examination and syllabus",
  url: "https://ifsca.gov.in/CommonDirect/ViewFile?fileName=IFSCA_RECRUITMENT_EXERCISE___RECRUITMENT_OF_OFFICER_GRADE_A__ASSISTANT_MANAGER___2025_20250910_1027.pdf&id=21626bde60601ef44a0ed02201c1f945",
  note: "Choose the General, Legal or IT stream before reading the Paper 2 requirements. Check separate instructions for the IT coding test.",
});
add(["IMAT"], {
  kind: "Syllabus",
  label: "MUR · 2026–27 English medical admissions, decree 1005",
  note: "Direct access may be restricted. Look for Allegato A dated 6 August 2026. The ministry index lists this annex, but its full text could not be checked. The earlier annex is provided for comparison only.",
  url: "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1005-del-06-08-2026",
  sections: [
    {
      label: "MUR · earlier 2025 syllabus, Annex A",
      url: "https://www.mur.gov.it/sites/default/files/2025-08/Decreto%20ministeriale%20n.%20599%20del%2007-08-2025%20-%20Allegato%20A.pdf",
    },
  ],
});
add(["IMU CET"], {
  kind: "Exam guide",
  label: "Indian Maritime University · 2026–27 prospectus",
  note: "Choose the programme before reading the CET scheme. Undergraduate and postgraduate papers have different subject combinations.",
  url: "https://www.imu.edu.in/imunew/uploads/files/admissions/2026/Prospectus_2026-27_09022026.pdf",
});
add(["INI CET"], {
  kind: "Exam guide",
  label: "AIIMS · INI CET January 2027",
  note: "Select the PG course and read both parts of the prospectus for your session.",
  url: "https://www.aiimsexams.ac.in/notification/6aaab710c7a01ed08da4242d",
});
add(["INI SS"], {
  kind: "Exam guide",
  label: "AIIMS · INI SS July 2026",
  note: "The session prospectus covers specialty selection. Check for the next intake before using its scheme.",
  url: "https://aiimsexams.ac.in/prospectus/69ca86d59edaf0a2bc4ca033",
});
add(["IPMAT"], {
  kind: "Authority directory",
  label: "IIM Indore · IPM admission policy",
  note: "Check the aptitude test and interview separately. Other institutes may use a different selection process.",
  url: "https://iimidr.ac.in/programmes/academic-programmes/five-year-integrated-programme-in-management-ipm/ipm-admissions-details/",
});
add(["IRCON recruitment"], {
  kind: "Authority directory",
  label: "IRCON · recruitment",
  url: "https://www.ircon.org/welcome-ircon-international-limited",
});
add(["IRDAI Assistant Manager"], {
  kind: "Authority directory",
  label: "IRDAI · careers",
  note: "Find the current assistant manager notification and stream-specific annexures.",
  url: "https://irdai.gov.in/careers",
});
add(["ISRO Scientist Engineer"], {
  kind: "Exam guide",
  label: "ISRO · scientist and engineer recruitment",
  note: "Match the recruitment code and engineering branch. Check for changes in the current advertisement.",
  url: "https://www.isro.gov.in/ICRB_Recruitment13.html",
});
add(["ITI trade theory", "ITI trade practical"], {
  kind: "Authority directory",
  label: "DGT · Craftsmen Training Scheme trades",
  note: "Choose your ITI trade, training year and curriculum revision. Review trade theory and workshop competencies separately.",
  url: "https://dgt.gov.in/en/cts-details",
});
add(["Indian Bank recruitment"], {
  kind: "Authority directory",
  label: "Indian Bank · careers",
  url: "https://indianbank.bank.in/en/career/",
});
add(["Indian Overseas Bank recruitment"], {
  kind: "Authority directory",
  label: "Indian Overseas Bank · careers",
  url: "https://www.iob.bank.in/en/Careers",
});
add(["JIPMAT"], {
  kind: "Authority directory",
  label: "NTA · JIPMAT information",
  note: "Choose the information bulletin for the intake you are applying to.",
  url: "https://exams.nta.nic.in/JIPMAT/",
});
add(["JK Civil Judge"], {
  kind: "Exam guide",
  label: "JKPSC · civil judge notification",
  url: "https://jkpsc.nic.in/Pdf/Downloader1.ashx?nid=17223&type=n",
});
add(["JKCET"], {
  kind: "Authority directory",
  label: "J&K Board of Professional Entrance Examinations",
  url: "https://www.jkbopee.gov.in/",
});
add(["JKPSC CCE"], {
  kind: "Exam guide",
  label: "JKPSC · combined competitive examination rules 2018",
  note: "Review the current notification for amendments to the general studies and mains scheme.",
  url: "https://jkpsc.nic.in/pdf/SRO_103_CCE_2018.pdf",
});
add(["JNVST Class 6"], {
  kind: "Authority directory",
  label: "Navodaya Vidyalaya Samiti · admissions",
  note: "Open the Class VI selection test prospectus and match the intended admission year.",
  url: "https://navodaya.gov.in/",
});
add(["JPSC Civil Services"], {
  kind: "Syllabus",
  label: "JPSC · combined civil services, advertisement 01/2026",
  url: "https://www.server.jpsc.gov.in/data/Advertisement_01_26_dated_29_01_2026-1.pdf",
  note: "Direct access may be restricted. Read the examination plan and the preliminary and main paper syllabi. Confirm the advertisement number before using this scheme.",
});
add(["Jharkhand Civil Judge"], {
  kind: "Authority directory",
  label: "JPSC · judicial recruitment syllabi",
  url: "https://www.jpsc.gov.in/index.php/Syllabus.php",
});
add(["KCET"], {
  kind: "Authority directory",
  label: "Karnataka Examinations Authority · UGCET",
  url: "https://cetonline.karnataka.gov.in/kea/",
});
add(["KCSE"], {
  kind: "Exam guide",
  label: "KNEC · KCSE regulations by subject, 2024",
  url: "https://www.knec.ac.ke/wp-content/uploads/2026/01/KCSE_Regulations_2024.pdf",
  note: "Direct access may be restricted. Check subject groupings and examination requirements against the KICD syllabus for your cohort.",
  sections: [{ label: "KNEC · KCSE updates", url: "https://knec.ac.ke/services/school-exams/k-c-s-e/" }],
});
add(["KEAM"], {
  kind: "Authority directory",
  label: "Kerala CEE · KEAM 2027 documents",
  note: "Open the current prospectus and syllabus annexures for your entrance paper. Use the previous syllabus only for comparison.",
  url: "https://cee.kerala.gov.in/KEAM/",
  sections: [
    {
      label: "KEAM 2026 · Annexure I entrance syllabi",
      url: "https://cee.kerala.gov.in/keam2026/pdf/Prospectus.pdf",
    },
  ],
});
add(["KPSC KAS"], {
  kind: "Authority directory",
  label: "UPSC · state commission directory",
  note: "Follow the link for the state and match its civil service notification and exam stage.",
  url: "https://www.upsc.gov.in/state-public-service-commissions/",
});
add(["KTET"], {
  kind: "Syllabus",
  label: "Kerala TET · category syllabi",
  note: "Select the teaching category first. Use the KTET Syllabus menu to locate that category’s paper.",
  url: "https://ktet.kerala.gov.in/syllabus.php",
});
add(["KVS teacher recruitment", "NVS teacher recruitment"], {
  kind: "Syllabus",
  label: "CBSE · KVS and NVS teaching posts 2025",
  note: "Choose the job title and subject, then review the Tier II content for that role.",
  url: "https://www.cbse.gov.in/cbsenew/documents/Syllabus_Teaching_Post_KVS_NVS_2025_13112025.pdf",
});
add(["Kaoyan"], {
  kind: "Exam guide",
  label: "Ministry of Education · 2027 master’s admission rules",
  note: "Identify national papers and those written by the admitting university. Check the programme catalogue for the actual subject codes.",
  url: "https://www.moe.gov.cn/srcsite/A15/moe_778/s3261/202609/t20260923_1451734.html",
});
add(["Karnataka Civil Judge"], {
  kind: "Authority directory",
  label: "Department of Justice · court directory",
  note: "Open the Karnataka High Court recruitment section for Civil Judge and match the notification year.",
  url: "https://doj.gov.in/high-courts/",
});
add(["Konkur"], {
  kind: "Syllabus",
  label: "Sanjesh · Konkur 1406 prescribed textbooks (PDF)",
  url: "https://www.sanjesh.org/_sanjesh/documents/%D9%81%D9%87%D8%B1%D8%B3%D8%AA%20%D8%AF%D8%B1%D9%88%D8%B3%20%D8%A7%D8%B2%D9%85%D9%88%D9%86%20%D8%B3%D8%B1%D8%A7%D8%B3%D8%B1%DB%8C%20%D8%B3%D8%A7%D9%84%2014061406.pdf",
  note: "Direct access may be restricted. If the PDF is blocked, search Sanjesh for فهرست دروس و کتاب‌های منبع سؤالات آزمون سراسری سال ۱۴۰۶. Choose your examination group and match each book by code, grade and print year. Check exceptions and exclusions before studying.",
  units: [
    "Choose mathematics and technical sciences, experimental sciences, humanities, arts or foreign languages.",
    "Check the standard editions first · Grade 10 (1403), Grade 11 (1404) and Grade 12 (1405). Follow the edition listed for your specific book.",
  ],
  sections: [
    {
      label: "Ministry of Science · Konkur 1406 announcement (Telegram)",
      url: "https://t.me/s/msrt_iri/46597",
    },
  ],
});
add(["LEK"], {
  kind: "Syllabus",
  label: "Poland CEM · LEK subject distribution, 2025 regulation",
  note: "Direct access may be restricted. Select LEK in the CEM catalogue for medical graduates. Check the subject distribution and compare the current rules with the published question bank.",
  units: [
    "Internal medicine, paediatrics, surgery and oncology",
    "Obstetrics and gynaecology, psychiatry and family medicine",
    "Emergency and intensive care",
    "Medical ethics, law, certification and public health",
  ],
  url: "https://cem.edu.pl/legis/rozp_LEK.pdf",
});
add(["LIC AAO"], {
  kind: "Exam guide",
  label: "LIC · AAO Generalist 2025 recruitment and examination scheme",
  url: "https://www.licindia.in/documents/d/guest/aao-generalist-notification-2025-final",
  note: "Use the preliminary and main examination tables for generalists. For a specialist role, select the matching handout and check the separate recruitment notice.",
  sections: [
    {
      label: "LIC · Phase II handouts by stream",
      url: "https://www.licindia.in/download-handouts-for-phase-ii-exam-dated-08.11.2025",
    },
  ],
});
add(["LIC ADO"], {
  kind: "Exam guide",
  label: "LIC · apprentice development officer notice",
  note: "Verify your zone and applicant category against the current vacancy. The earlier notice illustrates the selection process.",
  url: "https://licindia.in/documents/d/guest/ncz_notification",
});
add(["LIC Assistant"], {
  kind: "Exam guide",
  label: "LIC · assistant main examination handout",
  url: "https://www.licindia.in/documents/d/guest/asst-main-exam-info-handout-english",
});
add(["Lok Sewa"], {
  kind: "Syllabus",
  label: "Nepal PSC · course and syllabus directory",
  note: "Select the service, grade and open or internal recruitment route.",
  url: "https://www.psc.gov.np/category/course",
});
add(["MAHA TET"], {
  kind: "Syllabus",
  label: "Maharashtra TET · Paper I and II syllabus (Marathi)",
  url: "https://mahatet.in/Main/DownloadMedia?fileName=MAHATET_Syllabus.pdf&folderName=ImportantDocuments",
  note: "Choose the paper for your teaching level and check the language and subject options against your current notification.",
  sections: [{ label: "Maharashtra TET · session updates", url: "https://mahatet.in/" }],
});
add(["MCCQE"], {
  kind: "Syllabus",
  label: "Medical Council of Canada · examination objectives",
  note: "Use the objectives directory to locate clinical presentations and physician competencies.",
  url: "https://mcc.ca/objectives/",
});
add(["MDCAT"], {
  kind: "Exam guide",
  label: "UHS Lahore · MDCAT 2026 essentials",
  note: "Read the test scope for the 2026 intake. Confirm the provincial testing body and any changes issued by PMDC.",
  url: "https://uhs.edu.pk/downloads/MDCAT2026EssentialsFinal.pdf",
});
add(["MECEE BL"], {
  kind: "Syllabus",
  label: "Nepal MEC · bachelor entrance syllabus, revised 2026",
  url: "https://www.mec.gov.np/en/detail/syllabus-for-bachelor-level-common-entrance-examination-2020-revised-2026",
  note: "Choose the programme in the revised bachelor entrance document. Compare its subject weights with the notice for your intake.",
});
add(["MECON recruitment"], {
  kind: "Authority directory",
  label: "MECON · jobs",
  url: "https://meconlimited.co.in/jobs.aspx",
});
add(["MET"], {
  kind: "Syllabus",
  label: "MAHE · MET and department test syllabi",
  note: "Select the exact programme. The admission test and the department test can have different subject lists.",
  url: "https://www.manipal.edu/admissions/entrance-exams/manipal-entrance-test-met-and-department-test-dt/met-dt-syllabus",
});
add(["MIDHANI recruitment"], {
  kind: "Authority directory",
  label: "MIDHANI · careers",
  url: "https://midhani-india.in/department_hrd/career-at-midhani/",
});
add(["MIR"], {
  kind: "Exam guide",
  label: "Spanish health ministry · specialist training intake",
  note: "Review the linked call for applications and select the medicine pathway. The intake announcement is not a chapter list.",
  url: "https://www.sanidad.gob.es/gabinete/notasPrensa.do?id=6972&metodo=detalle",
});
add(
  [
    "MP Civil Judge",
    "Kerala Judicial Service",
    "Chhattisgarh Civil Judge",
    "Assam Judicial Service",
    "Goa Civil Judge",
    "Meghalaya Judicial Service",
    "Mizoram Judicial Service",
    "Nagaland Judicial Service",
    "Arunachal Pradesh Judicial Service",
  ],
  {
    kind: "Authority directory",
    label: "Department of Justice · high court directory",
    note: "Find the court responsible for this jurisdiction. Look for the judicial service grade, applicable local acts, language papers and current recruitment rules.",
    url: "https://doj.gov.in/high-courts/",
  },
);
add(["MPPSC State Service"], {
  kind: "Authority directory",
  label: "Madhya Pradesh PSC · examination notices",
  note: "Check the State Service Examination section for a current preliminary and main syllabus.",
  url: "https://mppsc.mp.gov.in/",
});
add(["MPSC Rajyaseva"], {
  kind: "Authority directory",
  label: "MPSC · civil service syllabus directory",
  note: "Choose the state civil services gazetted examination and check the syllabus revision date for each stage.",
  url: "https://mpsc.gov.in/examination_syllabus/18",
});
add(["Maharashtra Civil Judge JMFC"], {
  kind: "Authority directory",
  label: "Maharashtra PSC · examination syllabi",
  note: "Choose Civil Judge Junior Division and Judicial Magistrate First Class. Check the recruitment year and stage.",
  url: "https://mpsc.gov.in/examination_syllabus/18",
});
add(["Manipur Judicial Service"], {
  kind: "Syllabus",
  label: "Manipur High Court · grade III syllabus",
  url: "https://hcmimphal.nic.in/Documents/SyllabusMJSGrade-III.pdf",
});
add(["Manipur PSC"], {
  kind: "Syllabus",
  label: "Manipur PSC · combined civil services 2022 syllabus",
  url: "https://mpscmanipur.gov.in/files/2022/MCSCCE_2022/SyllabiOf_MCSCCE2022.pdf",
  note: "Part A covers the preliminary exam and Part B covers mains. Check for amendments for your sitting.",
});
add(["Matura Shtetërore"], {
  kind: "Syllabus",
  label: "Albania · Matura 2027 subject programmes",
  url: "https://qsha.gov.al/programet-orientuese-matura-shteterore-2027/",
});
add(["Maturita Czechia"], {
  kind: "Syllabus",
  label: "CERMAT · examination requirements by subject",
  url: "https://maturita.cermat.cz/menu/katalogy-pozadavku",
});
add(["Maturita Slovakia"], {
  kind: "Authority directory",
  label: "Slovakia · Maturita 2026–27 materials",
  url: "https://www2.nucem.sk/sk/merania/narodne-merania/maturita",
});
add(["Maturski ispit"], {
  kind: "Authority directory",
  label: "Montenegro · examination centre",
  url: "https://iccg.co.me/",
});
add(["Meghalaya PSC"], {
  kind: "Syllabus",
  label: "Meghalaya PSC · MCS 2025 syllabus",
  url: "https://mpsc.meghalaya.gov.in/syllabus/MCS_Syllabus2025.pdf",
});
add(["Mizoram Civil Services"], {
  kind: "Syllabus",
  label: "Mizoram PSC · combined competitive examination rules 2025",
  url: "https://mpsc.mizoram.gov.in/uploads/attachments/2025/05/ed66b8372965ef5a6f0d0742da1aa831/rules-the-mizoram-civil-services-combined-competitive-examination-rules-2025.pdf",
  note: "Start with Schedule I for the preliminary papers. Review the compulsory main papers and qualifying requirements separately.",
});
add(["NABARD Development Assistant"], {
  kind: "Exam guide",
  label: "NABARD · earlier Development Assistant mains handout",
  note: "Direct access may be restricted. Check the recruitment year and whether the post is Development Assistant or Development Assistant (Hindi). Match the preliminary and main handouts separately.",
  units: [
    "Reasoning and quantitative aptitude",
    "Agriculture, rural development and banking awareness",
    "Computer knowledge",
    "Descriptive English",
  ],
  url: "https://www.nabard.org/auth/writereaddata/CareerNotices/1212221204development-assistant-Information-handout-eng.pdf",
});
add(["NABARD Grade A"], {
  kind: "Exam guide",
  label: "NABARD · Grade A 2025 examination scheme",
  url: "https://www.nabard.org/auth/writereaddata/CareerNotices/0512255230Final%20Advertisement%20Grade%20A%20%28RDBS%2C%20Legal%2C%20P%26SS%29%202025%20%281%29.pdf",
  note: "Direct access may be restricted. Select RDBS, Legal or Protocol and Security. If the PDF is unavailable, look up Grade A on the recruitment portal and match the discipline.",
  sections: [{ label: "National Career Service · recruitment notices", url: "https://www.ncs.gov.in/" }],
});
add(["NABARD Grade B"], {
  kind: "Selection needed",
  label: "National Career Service · recruitment search",
  note: "Match Grade B and the service in your notice. Grade A and development assistant material is separate.",
  url: "https://www.ncs.gov.in/",
});
add(["NBCC recruitment"], {
  kind: "Authority directory",
  label: "NBCC · careers",
  url: "https://nbccindia.in/webEnglish/jobs/utils/webEnglish/Tenders",
});
add(["NCET"], {
  kind: "Syllabus",
  label: "NTA · NCET 2026 subject syllabi",
  note: "Use the paper codes selected in the application. Check the language, domain and teaching aptitude files separately.",
  url: "https://exams.nta.nic.in/ncet-2026-syllabus/",
});
add(["NEST"], {
  kind: "Syllabus",
  label: "NEST · 2027 syllabus",
  note: "Read the scope of each science section and confirm the scoring rules in the current brochure.",
  units: ["Biology", "Chemistry", "Mathematics", "Physics"],
  url: "https://www.nestexam.in/docs/27/NEST2027_Syllabus.pdf?v=1.1",
});
add(["NFL recruitment"], {
  kind: "Authority directory",
  label: "National Fertilizers · careers",
  url: "https://www.nationalfertilizers.com/",
});
add(["NHB Assistant Manager"], {
  kind: "Exam guide",
  label: "NHB · objective and descriptive examination handout",
  url: "https://www.nhb.org.in/wp-content/uploads/2022/12/Information-Handout-English.pdf",
});
add(["NHPC recruitment"], {
  kind: "Authority directory",
  label: "NHPC · jobs",
  url: "https://www.nhpcindia.com/welcome/job/30.html",
});
add(["NIACL AO"], {
  kind: "Exam guide",
  label: "New India Assurance · AO generalist Phase II",
  note: "Use this handout for the generalist main paper only.",
  url: "https://www.newindia.co.in/cms/7904d0da-f1f8-4d58-8e3d-454d2ce4926b/ENGLISH%20GENERALISTS%20Corrected%20Phase%20II.pmd.pdf?guest=true",
});
add(["NIACL Assistant"], {
  kind: "Authority directory",
  label: "New India Assurance · recruitment notices",
  url: "https://www.newindia.co.in/recruitment/list",
});
add(["NICL AO"], {
  kind: "Authority directory",
  label: "National Insurance · recruitment portal",
  url: "https://nationalinsurance.nic.co.in/",
});
add(["NID DAT BDes"], {
  kind: "Authority directory",
  label: "NID · BDes admissions 2027–28",
  note: "Choose the BDes handbook for the institute and pathway you are applying to. Check the admission stages and current amendments.",
  url: "https://admissions.nid.edu/NIDA2027/default.aspx",
});
add(["NID DAT MDes"], {
  kind: "Authority directory",
  label: "NID · MDes admissions 2027–28",
  note: "Open the MDes admissions handbook for the relevant discipline and check the DAT stages. The BDes handbook uses a different route.",
  url: "https://admissions.nid.edu/NIDA2027/default.aspx",
});
add(["NIPER JEE"], {
  kind: "Authority directory",
  label: "NIPER · admission information",
  url: "https://niperhyd.ac.in/Admissions_of_NIPERs.html",
});
add(["NMMS Class 8"], {
  kind: "Selection needed",
  label: "Ministry of Education · board directory",
  note: "The state or union territory conducts the test. Check its current notice for the mental ability and scholastic aptitude papers.",
  url: "https://boardresults.education.gov.in/educational-boards",
});
add(["NPSC"], {
  kind: "Syllabus",
  label: "Nagaland PSC · revised NCS pattern and syllabus 2026",
  url: "https://npsc.nagaland.gov.in/notification/178220292129536",
});
add(["National Senior Certificate"], {
  kind: "Exam guide",
  label: "South Africa DBE · Grade 12 subject guidelines, 2021",
  url: "https://www.education.gov.za/2021Grade12ExamGuidelines.aspx",
  note: "Choose the subject and language. Compare these examination guidelines with the current CAPS and any later subject circulars.",
});
add(["Navodaya Class 9 selection"], {
  kind: "Authority directory",
  label: "NVS · Class IX lateral entry",
  note: "Choose the current prospectus for Class IX. The Class VI test follows another scheme.",
  url: "https://cbseitms.nic.in/2026/nvsix_9/",
});
add(["Navy Agniveer SSR"], {
  kind: "Syllabus",
  label: "Indian Navy · Agniveer SSR syllabus",
  note: "The SSR subject list covers four areas. Check the intake notice for the current pattern.",
  units: ["Science and applied physics", "Mathematics", "English usage", "General awareness"],
  url: "https://www.joinindiannavy.gov.in/files/agniveers/SYLLABUS_AGNIVEERS_SSR.pdf",
});
add(["Numerus fixus selection"], {
  kind: "Selection needed",
  label: "Dutch selection procedure · numerus fixus",
  note: "The university and degree determine the selection test. Check the faculty’s assessment method and deadlines.",
  url: "https://www.studiekeuze123.nl/studiekeuzegids/selectieprocedure-numerus-fixus",
});
add(["Nursing registration examination"], {
  kind: "Exam guide",
  label: "Indian Nursing Council · BSc nursing curriculum",
  note: "Match your programme and batch to the regulations. Check the state nursing council separately for registration requirements.",
  url: "https://indiannursingcouncil.org/uploads/pdf/1721729420322495875669f818c3c371.pdf",
});
add(["OET"], {
  kind: "Exam guide",
  label: "OET · test overview",
  note: "Read the subtest descriptions. Confirm the profession for the speaking and writing tasks.",
  url: "https://oet.com/test/test-overview",
});
add(["OICL AO"], {
  kind: "Authority directory",
  label: "Oriental Insurance · careers",
  url: "https://www.orientalinsurance.org.in/careers",
});
add(["OIL India recruitment"], {
  kind: "Authority directory",
  label: "Oil India · careers",
  url: "https://www.oil-india.com/careeroil",
});
add(["OPSC OCS"], {
  kind: "Syllabus",
  label: "OPSC · Odisha Civil Services 2026 syllabus",
  url: "https://opsc.gov.in/wp-content/uploads/2026/12/172627_OCS26_Syllabus.pdf",
  note: "Use the syllabus for the mains essay, general studies and optional papers. Check the advertisement for the preliminary stage.",
  sections: [
    {
      label: "OPSC · Odisha Civil Services 2026 advertisement",
      url: "https://opsc.gov.in/wp-content/uploads/2026/12/172627_OCS26_Advt.pdf",
    },
  ],
});
add(["Odisha Judicial Service"], {
  kind: "Exam guide",
  label: "OPSC · judicial service examination notice",
  url: "https://opsc.gov.in/wp-content/uploads/2026/06/022627_OJS_Advt.pdf",
});
add(["Oposiciones"], {
  kind: "Authority directory",
  label: "Spanish administration · public employment search",
  url: "https://administracion.gob.es/empleopublico/guia-buscador",
});
add(["PAES"], {
  kind: "Exam guide",
  label: "DEMRE · PAES compulsory and elective tests",
  url: "https://portaldemre.demre.cl/paes/factores-seleccion/pruebas-acceso-paes",
  note: "Direct access may be restricted. Choose the tests your programme requires. Check the topic list for the correct regular or winter sitting, including whether Mathematics 2 is required.",
});
add(["PAU"], {
  kind: "Exam guide",
  label: "Spain · university access assessment framework",
  note: "Check your autonomous community and subject options for specific assessment criteria.",
  url: "https://www.educacionfpydeportes.gob.es/dam/jcr%3Ab39994b2-7842-4fd6-9754-4c7590551f18/rd-acceso-admision-universidad-b.pdf",
});
add(["PFC recruitment"], {
  kind: "Authority directory",
  label: "Power Finance Corporation · jobs on offer",
  note: "Identify the advertisement and post code. Check for cancellations and the selection stages listed for your engineering or non-technical role.",
  url: "https://www.pfcindia.co.in/en/data/careers/jobs-on-offer",
});
add(["PFRDA Grade A"], {
  kind: "Exam guide",
  label: "PFRDA · Grade A recruitment notice",
  url: "https://www.pfrda.org.in/documents/33652/212847/Recruitment%2Bof%2BOfficer%2BGrade%2BA%2B%28Assistant%2BManager%29-2026.pdf/1b0fe28a-6d0a-c417-c624-492e4bd8da3f?download=true&version=1.0",
});
add(["PLAB 1"], {
  kind: "Exam guide",
  label: "GMC · PLAB and the MLA content map",
  note: "The GMC links the licensing assessment content map to PLAB. Check the map for your test date.",
  url: "https://www.gmc-uk.org/education/medical-licensing-assessment/plab-and-the-mla",
});
add(["PPSC Punjab PCS"], {
  kind: "Authority directory",
  label: "Punjab PSC · recruitment notices",
  url: "https://ppsc.gov.in/",
});
add(["PSU apprenticeship"], {
  kind: "Selection needed",
  label: "Apprenticeship India · training opportunities",
  note: "Choose the employer, trade and intake. Confirm whether selection uses marks, an examination or an interview.",
  url: "https://www.apprenticeshipindia.gov.in/",
});
add(["PSU finance and accounts", "PSU human resources", "PSU legal officer", "PSU diploma trainee"], {
  kind: "Selection needed",
  label: "Department of Public Enterprises · enterprise directory",
  note: "Identify the employer, grade and vacancy number first. Check its advertisement for the subject paper, selection method and any accepted external score.",
  url: "https://dpe.gov.in/",
});
add(["PU BA LLB"], {
  kind: "Exam guide",
  label: "Panjab University · UG law 2026 prospectus",
  url: "https://www.uglaw.puchd.ac.in/pdf/uglaw_2026.pdf",
});
add(["Pancyprian Access Examinations"], {
  kind: "Exam guide",
  label: "Cyprus · Pancyprian examination guides",
  url: "https://panexams.moec.gov.cy/el/exetaseis/odigos-exetaseon",
});
add(["Panhellenic examinations"], {
  kind: "Syllabus",
  label: "Greek education ministry · 2027 examination scope",
  url: "https://www.minedu.gov.gr/site/70350-07-07-26-kathorismos-exetasteas-yles-gia-to-etos-2027-gia-ta-mathemata-pou-exetazontai-panelladika-gia-ten-eisagoge-sten-tritobathmia-ekpaideuse-apophoiton-g-taxes-emeresiou-genikou-lykeiou-kai-g-taxes-esperinou-genikou-lykeiou-2",
});
add(["Patent Agent Examination"], {
  kind: "Exam guide",
  label: "IP India · Patent Agent Examination 2026 Paper I",
  url: "https://ipindia.gov.in/storage/manual-content/e6c2086f-3497-4e63-aa33-c7e1765e08ce.pdf",
  note: "Use this paper for question types and mark allocation. Confirm the current legal provisions and Paper II requirements separately.",
  sections: [
    {
      label: "IP India · examination notices",
      url: "https://www.ipindia.gov.in/pages/patents/patent-agent/about-homepage",
    },
  ],
});
add(["Pharmacy professional examination"], {
  kind: "Syllabus",
  label: "Pharmacy Council of India · BPharm 2026 programme",
  note: "This syllabus covers the BPharm programme. Diploma, postgraduate and registration assessments use separate regulations.",
  url: "https://www.pci.gov.in/en/syllabus-bachelor-of-pharmacy-b-pharm-2026-as-per-nep-2020/",
});
add(["Polytechnic semester exams"], {
  kind: "Selection needed",
  label: "Education board directory",
  note: "A polytechnic’s examining body and programme determine the semester syllabus. Confirm the diploma branch, regulation and module code with the college.",
  url: "https://boardresults.education.gov.in/educational-boards",
});
add(["Prijemni ispit"], {
  kind: "Selection needed",
  label: "University of Belgrade · undergraduate admissions",
  note: "This is a university example. Choose the university and faculty that will set your entrance test.",
  url: "https://www.matf.bg.ac.rs/upis-oas/5/",
});
add(["Psychometric Entrance Test"], {
  kind: "Exam guide",
  label: "NITE · psychometric test from December 2026",
  note: "Check the admission session and separate English requirements. The revised test has two domains.",
  units: ["Verbal reasoning", "Quantitative reasoning"],
  url: "https://www.nite.org.il/news/notice-081026/?lang=en",
});
add(["Punjab Civil Service Judicial Branch"], {
  kind: "Exam guide",
  label: "Punjab and Haryana High Court · Punjab judicial branch rules",
  url: "https://highcourtchd.gov.in/sub_pages/left_menu/Rules_orders/jud_rules/PUNJAB%20CIVIL%20SERVICE%20%28Judicial%20Branch%29%20Rules.pdf",
});
add(["Punjab National Bank recruitment"], {
  kind: "Authority directory",
  label: "Punjab National Bank · recruitment",
  url: "https://pnb.bank.in/recruitments.aspx/document/Recruitments.aspx",
});
add(["Punjab and Sind Bank recruitment"], {
  kind: "Authority directory",
  label: "Punjab and Sind Bank · recruitment",
  url: "https://www.punjabandsind.bank.in/content/recruitment",
});
add(["Qudurat"], {
  kind: "Exam guide",
  label: "ETEC · GAT test taker’s guide",
  note: "Direct access may be restricted. Look for the ETEC General Aptitude Test guide in your test language. Separate verbal and quantitative practice from subject achievement testing.",
  units: ["Verbal comprehension and reasoning", "Quantitative comparisons and problem solving"],
  url: "https://media.etec.gov.sa/media/fw4be5em/gat-general-aptitude-test-gattest-taker-s-guide-en.pdf",
});
add(["RBI Assistant"], {
  kind: "Exam guide",
  label: "RBI · Assistant main examination, panel year 2025",
  url: "https://www.rbi.org.in/scripts/Bs_viewcontent.aspx?Id=5048",
  note: "Direct access may be restricted. Choose the information handout for the main examination. The preliminary test has a separate format.",
});
add(["RBI Grade B DSIM"], {
  kind: "Exam guide",
  label: "RBI · Grade B DSIM 2026 Papers II and III (Hindi)",
  url: "https://rbi.org.in/hindi1/Upload/content/PDFs/02DSIMCadreHindi_15072026.pdf",
  note: "Direct access may be restricted. Use this handout for the statistical cadre’s second phase. Check Paper I separately.",
});
add(["RCF recruitment"], {
  kind: "Authority directory",
  label: "RCF · recruitment",
  url: "https://rcfltd.com/hrrecruitment/recruitment-1",
});
add(["REC recruitment"], {
  kind: "Exam guide",
  label: "REC · archived advertisement 02/2024",
  note: "Direct access may be restricted. See Selection Process for the written test or interview provisions. Confirm the discipline and selection method for your specific vacancy.",
  url: "https://recindia.nic.in/uploads/files/co-hr-Detailed-Advertisement-02-2024.pdf",
});
add(["REET"], {
  kind: "Syllabus",
  label: "Rajasthan board · REET Level I child development and pedagogy",
  url: "https://rajeduboard.rajasthan.gov.in/RTET-REET/L1ChildDevelopmentandPedagogy.pdf",
  note: "Use all five Level I subject documents for primary teaching. For Level II, start with the separate pedagogy document and check the board for your language and subject options.",
  sections: [
    {
      label: "Level I · first language",
      url: "https://rajeduboard.rajasthan.gov.in/RTET-REET/L1Language1.pdf",
    },
    {
      label: "Level I · second language",
      url: "https://rajeduboard.rajasthan.gov.in/RTET-REET/L1Language2.pdf",
    },
    {
      label: "Level I · mathematics",
      url: "https://rajeduboard.rajasthan.gov.in/RTET-REET/L1Mathematics.pdf",
    },
    {
      label: "Level I · environmental studies",
      url: "https://rajeduboard.rajasthan.gov.in/RTET-REET/L1EnvironmentStudies.pdf",
    },
    {
      label: "Level II · child development and pedagogy",
      url: "https://rajeduboard.rajasthan.gov.in/RTET-REET/L2ChildDevelopmentandPedagogy.pdf",
    },
  ],
});
add(["RITES recruitment"], {
  kind: "Syllabus",
  label: "RITES · Assistant (HR) written test, April 2026",
  url: "https://www.rites.com/Upload/Career/Final_Asst_HR_Ad_%281%29_pdf-2026-Apr-10-11-17-29.pdf",
  note: "Direct access may be restricted. Use the written test syllabus for this vacancy only. Confirm the post and vacancy number for other roles.",
  sections: [{ label: "RITES · other vacancies", url: "https://rites.com/Career" }],
});
add(["RRB ALP"], {
  kind: "Syllabus",
  label: "RRB · Assistant Loco Pilot, CEN 01/2026",
  url: "https://www.rrbcdg.gov.in/uploads/2026/01-ALP/012026ALP-CEN.pdf",
  note: "Direct access may be restricted. Check the CBT 1 syllabus, then match your trade to the qualifying section of CBT 2. Confirm any changes on the recruitment board.",
  units: ["Mathematics and reasoning", "Basic science and engineering", "Trade syllabus", "Aptitude test"],
  sections: [
    {
      label: "RRB · notices and corrections",
      url: "https://rrb.indianrailways.gov.in/getdata?cennum=01/2026&loc=bengaluru&category=Notification",
    },
  ],
});
add(["RRB JE"], {
  kind: "Authority directory",
  label: "Indian Railways · junior engineer notices · CEN 04/2026",
  note: "Open the detailed employment notice in your language and check any corrections. Find the current Junior Engineer CEN. Confirm the technical discipline for the second stage before selecting technical subjects.",
  units: [
    "Mathematics and reasoning",
    "General science and awareness",
    "Technical abilities by engineering group",
  ],
  url: "https://rrb.indianrailways.gov.in/getdata?cennum=04/2026&loc=bengaluru&category=Notification",
});
add(["RRB NTPC"], {
  kind: "Authority directory",
  label: "Indian Railways · NTPC notices · CEN 06/2026",
  note: "This link covers graduate NTPC. Use the board’s recruitment menu for undergraduate NTPC. Open the detailed employment notice in your language and check any corrections. Choose graduate or undergraduate NTPC first. Find the corresponding Centralised Employment Notice (CEN) and review both computer-based stages.",
  units: ["Numerical ability", "General awareness", "Reasoning"],
  url: "https://rrb.indianrailways.gov.in/getdata?cennum=06/2026&loc=bengaluru&category=Notification",
});
add(["RRB Technician"], {
  kind: "Authority directory",
  label: "Indian Railways · technician notices · CEN 02/2026",
  note: "Open the detailed employment notice in your language and check any corrections. Choose the exact grade and trade first. Grade I Signal and Grade III have separate content requirements.",
  url: "https://rrb.indianrailways.gov.in/getdata?cennum=02/2026&loc=bengaluru&category=Notification",
});
add(["RailTel recruitment"], {
  kind: "Authority directory",
  label: "RailTel · careers",
  url: "https://www.railtel.in/careers.html",
});
add(["Railway Group D"], {
  kind: "Syllabus",
  label: "RRB · Level 1, CEN 09/2025",
  url: "https://www.rrbcdg.gov.in/uploads/2025/09-LVL1/092025-CEN.pdf",
  note: "Direct access may be restricted. Find the computer-based test syllabus in the detailed notice. Check the recruitment board for corrections.",
  sections: [
    {
      label: "Railway recruitment board · notices and corrections",
      url: "https://rrb.indianrailways.gov.in/getdata?cennum=09/2025&loc=bengaluru&category=Notification",
    },
  ],
});
add(["Registered Valuer examination"], {
  kind: "Syllabus",
  label: "IBBI · valuation syllabus for securities or financial assets",
  note: "For real estate or plant and machinery, choose the corresponding asset class instead.",
  url: "https://ibbi.gov.in/uploads/press/2024-01-10-150711-0uf7l-50277513bcc7d94092ce4ee2b6591aad.pdf",
});
add(["Riigieksamid"], {
  kind: "Authority directory",
  label: "Estonia · state examination materials",
  url: "https://www.harno.ee/riigieksamid",
});
add(["SBI Apprentice"], {
  kind: "Exam guide",
  label: "SBI · apprentice engagement 2026–27",
  url: "https://sbi.bank.in/documents/77530/57941334/19052026_ENGAGEMENT%2BOF%2BAPPRENTICE%2B2026%2BADVERTISEMENT%2BCRPD_APPR_2026-27_07.pdf",
});
add(["SBI CBO"], {
  kind: "Exam guide",
  label: "SBI · circle based officer recruitment test",
  url: "https://sbi.bank.in/documents/77530/52947104/28012026_Advertisement%2B-%2BFinal.pdf/3b8a2b1b-2c63-14d0-0938-bd66727dad43?download=true&t=1769602529122&version=1.0",
});
add(["SBI Clerk", "SBI SO"], {
  kind: "Authority directory",
  label: "SBI · current openings",
  note: "Open the full advertisement for the role and advertisement number. Specialist selection can differ by discipline.",
  url: "https://sbi.bank.in/web/careers/current-openings",
});
add(["SEBI Grade A"], {
  kind: "Exam guide",
  label: "SEBI · Grade A Phase II handout 2026",
  note: "Check the second paper for your stream. General, legal, research and IT roles have different subject requirements.",
  url: "https://www.sebi.gov.in/sebi_data/careerfiles/feb-2026/1770879184074.pdf",
});
add(["SIDBI Grade A", "SIDBI Grade B"], {
  kind: "Authority directory",
  label: "SIDBI · recruitment notices",
  note: "Select the grade and discipline in the current advertisement before choosing the written test subjects.",
  url: "https://www.sidbi.in/en/careers",
});
add(["SJVN recruitment"], {
  kind: "Authority directory",
  label: "SJVN · current jobs",
  url: "https://www.sjvn.nic.in/en/current-job",
});
add(["SPM"], {
  kind: "Exam guide",
  label: "Malaysian education ministry · 2025 assessment guide",
  note: "Direct access may be restricted. See Pentaksiran Pusat Sijil Pelajaran Malaysia for assessment components. Use the KSSM curriculum and assessment format for each subject code.",
  url: "https://moe.gov.my/storage/files/shares/pekeliling_dan_garis_panduan/Panduan%20Pengurusan%20PBS%20Edisi%201%20Tahun%202025.pdf",
  units: ["Oral assessment", "Written assessment and presentations", "Coursework, projects and modules"],
});
add(["SSC MTS"], {
  kind: "Exam guide",
  label: "SSC · MTS 2025 notice",
  note: "Find the computer-based examination section. Check the latest notice for any changes to the two sessions.",
  url: "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/notice_of_adv_mts_2025.pdf",
});
add(["SSC Selection Post"], {
  kind: "Exam guide",
  label: "SSC · Phase XIV selection posts 2026",
  note: "Check the post code. The scheme groups papers by the qualification required for the vacancy.",
  url: "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_RHQ_2026_phase_xiv.pdf",
});
add(["STPM"], {
  kind: "Syllabus",
  label: "Malaysian Examinations Council · revised STPM syllabi",
  note: "Select the subject code and check the first session to which the revised content applies.",
  url: "https://portal.mpm.edu.my/stpm/sukatan-pelajaran-peperiksaan-stpm-yang-dimurnikan",
});
add(["Saber 11"], {
  kind: "Exam guide",
  label: "ICFES · Saber 11 guide 2026-2, calendar A",
  note: "Direct access may be restricted. Look up Guía de orientación Saber 11, 2026-2 in the ICFES library. Confirm the calendar for your sitting. These five areas are a study index.",
  units: ["Critical reading", "Mathematics", "Social studies and citizenship", "Natural sciences", "English"],
  url: "https://www.icfes.gov.co/wp-content/uploads/2026/12/guia-orientacion-saber-11-2026-2.pdf",
});
add(["Science Olympiad"], {
  kind: "Syllabus",
  label: "SOF · science olympiad syllabi",
  note: "SOF is one possible organiser. Match the competition and grade before using these example sections.",
  url: "https://sofworld.org/sof-international-science-olympiad-syllabus",
});
add(["Scottish Highers"], {
  kind: "Syllabus",
  label: "Qualifications Scotland · subject directory",
  note: "Open the subject, then Higher, and use its course specification and assessment guidance.",
  url: "https://www.sqa.org.uk/sqa/45625.html",
});
add(["Sikkim Judicial Service"], {
  kind: "Exam guide",
  label: "Sikkim High Court · judicial service rules 2023",
  url: "https://hcs.gov.in/hcs/sites/default/files/rules/AmendedSuperiorJudicialServiceRules04.01.2023.pdf",
});
add(["Sikkim PSC"], {
  kind: "Exam guide",
  label: "Sikkim PSC · examination plan 2025",
  url: "https://spsc.sikkim.gov.in/Notices/US_AO_Plan_of_Examination_01_05_2025.pdf",
});
add(["Sri Lanka GCE Advanced Level"], {
  kind: "Syllabus",
  label: "Sri Lanka NIE · A Level business statistics",
  note: "These syllabi cover selected commerce subjects. Match the subject and effective year to your examination.",
  sections: [
    { label: "NIE · A Level economics", url: "https://nie.lk/pdffiles/tg/eALSyl%20Econ.pdf" },
    { label: "NIE · A Level business studies", url: "https://nie.lk/pdffiles/tg/eAL_Syl%20BusinessSt.pdf" },
  ],
  units: [
    "Business statistics · scope, applications and limitations",
    "Data classification and statistical techniques",
  ],
  url: "https://nie.lk/pdffiles/tg/e12syl68.pdf",
});
add(["State Matura"], {
  kind: "Exam guide",
  label: "North Macedonia · state Matura framework",
  url: "https://dic.edu.mk/wp-content/uploads/2016/12/koncepcijazadmmak.pdf",
});
add(["State eligibility test"], {
  kind: "Selection needed",
  label: "UGC · university directory",
  note: "Choose your state’s accredited SET agency and teaching subject. The agency’s notice determines whether the UGC NET subject syllabus applies.",
  url: "https://www.ugc.gov.in/",
});
add(["Studentereksamen STX"], {
  kind: "Syllabus",
  label: "Danish ministry · STX curricula by subject",
  url: "https://uvm.dk/uddannelse-til-unge/gymnasiale-uddannelser/fag-og-laereplaner/stx-laereplaner/",
});
add(["Supreme Court Law Clerk", "Supreme Court Junior Court Assistant"], {
  kind: "Authority directory",
  label: "Supreme Court of India · recruitment",
  note: "Match the vacancy title exactly. Open the short-term scheme for law clerks or the junior court assistant recruitment notice.",
  url: "https://www.sci.gov.in/recruitments/",
});
add(["Swiss Maturity"], {
  kind: "Exam guide",
  label: "Swiss education authority · federal maturity examination",
  note: "This reference covers the federal examination. Check cantonal rules for school-based routes.",
  url: "https://www.sbfi.admin.ch/de/schweizerische-maturitaetspruefung",
});
add(["TG EAPCET"], {
  kind: "Authority directory",
  label: "Telangana · EAPCET portal",
  url: "https://eapcet.tgche.ac.in/",
});
add(["TGAT"], {
  kind: "Syllabus",
  label: "MyTCAS · test blueprints and examples",
  note: "Select TGAT and the relevant component before using examples.",
  url: "https://www.mytcas.com/blueprint/",
});
add(["TGPSC Group I"], {
  kind: "Syllabus",
  label: "Telangana PSC · Group I, notification 02/2024",
  url: "https://websitenew.tgpsc.gov.in/preview/RElSRUNUUkVDUlVJVE1FTlROT1RJL05PVElGSUNBVElPTl9OT18wMi0yMDI0X0dyb3VwLUlfU2VydmljZXMgKDEpMjAyNDAyMjAxNDA3MzcucGRmr95v17a0y2d8i13v",
  note: "Open Annexure II for the screening test and main examination syllabi. Check for later changes to the scheme.",
});
add(["TIFR GS"], {
  kind: "Syllabus",
  label: "TIFR · GS 2027 computer science syllabus",
  note: "This covers the CS route only. Confirm the subject selected on your application.",
  units: ["Programming and data structures", "Operating systems and concurrency", "Databases and compilers"],
  url: "https://www.tifr.res.in/academics/docs/CS_LIDS_syllabus_2027.pdf",
});
add(["TNTET"], {
  kind: "Exam guide",
  label: "Tamil Nadu TRB · TNTET 2025 notification",
  url: "https://www.trb.tn.gov.in/admin/pdf/8170588055notific.pdf",
});
add(["TPSC Civil Services"], {
  kind: "Exam guide",
  label: "Tripura PSC · preliminary examination scheme",
  url: "https://tpsc.tripura.gov.in/sites/default/files/06031903.pdf",
});
add(["TS LAWCET", "TG PGLCET"], {
  kind: "Authority directory",
  label: "Telangana · LAWCET and PGLCET",
  note: "Choose LAWCET for an undergraduate law degree or PGLCET for the postgraduate paper. Check the relevant instruction booklet.",
  url: "https://lawcetadm.tgche.ac.in/index_LLB.html",
});
add(["Tamil Nadu Civil Judge"], {
  kind: "Syllabus",
  label: "TNPSC · Civil Judge 2023 examination and syllabus",
  url: "https://www.tnpsc.gov.in/Document/tamil/12_2023_CJ_ENG.pdf",
  note: "Match the preliminary and main papers to the syllabus in notification 12/2023. Check the current statutes and any later amendments.",
});
add(["Telangana Civil Judge"], {
  kind: "Authority directory",
  label: "Telangana High Court · recruitment",
  url: "https://tshc.gov.in/",
});
add(["Thanaweya Amma"], {
  kind: "Exam guide",
  label: "Egyptian education ministry · applied maths model paper 5",
  note: "Direct access may be restricted. English-language applied mathematics example. Choose your stream and check the current exam specifications before using this paper.",
  url: "https://ellibrary.moe.gov.eg/sec3guideforms/publish5/Applid_Math_EN_Model_5.pdf",
  units: ["Forces and moments", "Applied mechanics"],
});
add(["Toelatingsexamen arts"], {
  kind: "Authority directory",
  label: "Flanders · medical entry examinations",
  url: "https://www.vlaanderen.be/onderwijs-en-vorming/toelatingsexamens",
});
add(["Tripura Judicial Service"], {
  kind: "Syllabus",
  label: "Tripura High Court · grade I written examination and interview",
  note: "Grade I direct recruitment only. A junior judicial post requires its own notice.",
  url: "https://thc.nic.in/notification/thc_2218_12_012023.pdf",
});
add(["UACE"], {
  kind: "Syllabus",
  label: "Uganda NCDC · advanced science and agriculture syllabi",
  note: "This volume covers a subset of A level subjects. Check the curriculum volume for each selected paper.",
  url: "https://ncdc.go.ug/wp-content/uploads/2024/02/Biol_Chem_Agric_Subjects-Final.pdf",
});
add(["UCO Bank recruitment"], {
  kind: "Exam guide",
  label: "UCO Bank · generalist and specialist recruitment 2026–27",
  note: "Direct access may be restricted. Choose the advertised post under UCO Bank job opportunities. Check the selection method, online exam sections and any amended notices.",
  url: "https://www.ucobank.com/documents/20120/388920/Advertisement%2BGeneralist%2B%26%2BSpecialist%2B13.01.2026.pdf/7d353b84-f6a0-6d8d-a0f8-7b2f872ee5f5?t=1768316982069",
});
add(["UIIC AO"], {
  kind: "Selection needed",
  label: "National Career Service · recruitment search",
  note: "Find the UIIC administrative officer notice and select generalist or the advertised specialist branch.",
  url: "https://www.ncs.gov.in/",
});
add(["UNAM admission exam"], {
  kind: "Authority directory",
  label: "UNAM · undergraduate admission guides",
  url: "https://www.case.unam.mx/ingreso/licenciatura/guias",
});
add(["UNMSM admission"], {
  kind: "Authority directory",
  label: "San Marcos · admission 2027-I",
  url: "https://admision.unmsm.edu.pe/portal/admision2027-i/",
});
add(["UPPSC PCS"], {
  kind: "Syllabus",
  label: "UPPSC · PCS 2026 notice and preliminary syllabus",
  url: "https://uppsc.up.nic.in/OuterPages/View_Enclosure.aspx?FID=929&ID=114&flag=E",
});
add(["UPSC EPFO APFC"], {
  kind: "Exam guide",
  label: "UPSC · assistant provident fund commissioner test",
  note: "Read the APFC recruitment test notice for the scope of the paper.",
  url: "https://www.upsc.gov.in/uploads/2026/12/RT-TT-80-APFC-EPFO-Engl-091226.pdf",
});
add(["UPSC EPFO EO AO"], {
  kind: "Exam guide",
  label: "UPSC · EPFO enforcement and accounts test",
  note: "Match the EO/AO vacancy and check the recruitment test scheme and syllabus annexure.",
  url: "https://www.upsc.gov.in/uploads/2026/06/RT-FScrtyNotice-156-EOAO-EPFO-engl-191126.pdf",
});
add(["UPSSSC PET"], {
  kind: "Authority directory",
  label: "UPSSSC · PET notices",
  url: "https://upsssc.gov.in/",
});
add(["UPTET"], {
  kind: "Authority directory",
  label: "UP Education Service Selection Commission · notices",
  url: "https://upessc.up.gov.in/",
});
add(["Unified National Testing"], {
  kind: "Syllabus",
  label: "Kazakhstan NTC · UNT mathematical literacy from 2026",
  url: "https://new.testcenter.kz/wp-content/uploads/2025/10/08_%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B0%D1%8F-%D0%B3%D1%80%D0%B0%D0%BC%D0%BE%D1%82%D0%BD%D0%BE%D1%81%D1%82%D1%8C.pdf",
  note: "This specification covers mathematical literacy only. Check the other compulsory tests and your programme’s two profile subjects.",
  sections: [
    {
      label: "NTC · other tests and announcements",
      url: "https://testcenter.kz/?custom_news_section=%F0%9F%8E%93%D1%83%D0%B2%D0%B0%D0%B6%D0%B0%D0%B5%D0%BC%D1%8B%D0%B5-%D0%B0%D0%B1%D0%B8%D1%82%D1%83%D1%80%D0%B8%D0%B5%D0%BD%D1%82%D1%8B-2027&lang=ru",
    },
  ],
});
add(["Union Bank of India recruitment"], {
  kind: "Authority directory",
  label: "Union Bank · recruitment",
  url: "https://www.unionbankofindia.bank.in/en/common/recruitment",
});
add(
  [
    "University PhD entrance",
    "PhD coursework",
    "Doctoral comprehensive exam",
    "PhD viva",
    "UG semester exams",
    "UG practicals",
    "PG semester exams",
    "PG dissertation viva",
  ],
  {
    kind: "Selection needed",
    label: "UGC · higher education",
    note: "Your department sets the paper. Match the university, programme, regulation year and course code. For a viva or comprehensive exam, request the committee’s assessment rubric.",
    url: "https://www.ugc.gov.in/",
  },
);
add(["Uttarakhand Judicial Service"], {
  kind: "Syllabus",
  label: "Uttarakhand PSC · judicial service syllabus",
  url: "https://psc.uk.gov.in/public/uploads/syllabus/1854142749.pdf",
});
add(["Valstybiniai brandos egzaminai"], {
  kind: "Exam guide",
  label: "Lithuania · state examination FAQs",
  note: "Check the national assessment agency’s exam rules and select the correct subject and part before choosing a programme.",
  url: "https://www.nsa.smsm.lt/duk/valstybiniai-brandos-egzaminai/",
});
add(["WASSCE Ghana"], {
  kind: "Exam guide",
  label: "WAEC Ghana · private candidate registration 2026",
  note: "This covers the private candidate series. Check the current syllabus corresponding to each subject code.",
  url: "https://waecgh.org/wp-content/uploads/2026/08/UPDATED-2026-PC-2-REG.-MANUAL.pdf",
});
add(["WASSCE Nigeria"], {
  kind: "Authority directory",
  label: "WAEC Nigeria · subject learning resources",
  url: "https://www.waeconline.org.ng/e-learning/",
});
add(["WB TET"], {
  kind: "Exam guide",
  label: "West Bengal primary education board · TET 2023 example questions",
  note: "Earlier sample material for the primary test. Consult the current notification for the full syllabus.",
  url: "https://wbbpe.wb.gov.in/file/INFORMATION_PART-WISE_MODEL_QUESTIONS_TET-2023_16102023.pdf",
});
add(["WBJEE"], {
  kind: "Syllabus",
  label: "WBJEEB · WBJEE 2026 syllabus, Appendix 9",
  url: "https://cdnbbsr.s3waas.gov.in/s3d2a27e83d429f0dcae6b937cf440aeb1/uploads/2026/03/202603101506582412.pdf",
  note: "See Appendix 9 for mathematics, physics and chemistry. Check the board for changes for the next sitting.",
  sections: [{ label: "WBJEEB · information bulletins", url: "https://wbjeeb.nic.in/wbjee/" }],
});
add(["West Bengal Judicial Service"], {
  kind: "Syllabus",
  label: "WBPSC · Judicial Service 2024 scheme and syllabus",
  url: "https://psc.wb.gov.in/Download?param1=20250813164846_SS_WBJS_2024.pdf&param2=advertisement",
  note: "Direct access may be restricted. Check preliminary subjects and the compulsory and optional final papers for this cycle.",
});
add(["ZIMSEC A Level"], {
  kind: "Syllabus",
  label: "Zimbabwe Ministry of Education · Advanced Level syllabi",
  url: "https://mopsemashwest.gov.zw/Site/Advanced_Level_Syllabi.html",
  note: "Direct access may be restricted. Choose your Form 5–6 subject from the Mashonaland West education office directory. Check the edition and component codes with your school.",
});
add(["Érettségi"], {
  kind: "Exam guide",
  label: "Hungarian legislation register · exam regulation 100/1997",
  note: "Direct access may be restricted. Use the regulation to check the examination framework. Look up the subject requirements for középszint or emelt szint at Oktatási Hivatal.",
  url: "https://njt.jog.gov.hu/jogszabaly/1997-100-20-22",
});
