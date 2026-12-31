// Exam-specific primary sources. A cycle, scope or document type belongs in every label.
// Only the listed entries inherit a reference. Regional and personal records never do.
export type Reference = { label: string; url: string };
const sources = new Map<string, Reference>();
function register(names: string[], label: string, url: string) {
  for (const name of names) sources.set(name, { label, url });
}
export const officialReference = (name: string) => sources.get(name);
register(
  ["JEE Main", "JEE Main BArch"],
  "NTA · JEE Main 2027 syllabus",
  "https://jeemain.nta.nic.in/document/syllabus-2027/",
);
register(["JEE Advanced"], "IIT Delhi · JEE Advanced 2027 syllabus", "https://jeeadv.ac.in/syllabus.html");
register(
  ["NEET UG"],
  "NTA · NEET UG 2026 syllabus",
  "https://neet.nta.nic.in/document/syllabus-for-neet-ug-2026-examination/",
);
register(
  ["CBSE Class 9", "CBSE Class 10", "CBSE Class 11", "CBSE Class 12"],
  "CBSE · 2026–27 curriculum",
  "https://cbseacademic.nic.in/curriculum_2027.html",
);
register(
  ["CUET UG", "ICAR UG via CUET", "BHU law via CUET"],
  "NTA · CUET UG 2026 subject syllabi",
  "https://cuet.nta.nic.in/cuetug-2026-syllabus/",
);
register(
  ["CUET PG", "DU LLB via CUET PG", "CUET PG LLM"],
  "NTA · CUET PG paper syllabi",
  "https://exams.nta.nic.in/cuet-pg/syllabus/",
);
register(["UGC NET"], "UGC · NET subject syllabi", "https://www.ugcnetonline.in/syllabus-new.php");
register(
  ["Joint CSIR UGC NET"],
  "CSIR · NET scheme and syllabi",
  "https://www.csirhrdg.res.in/Home/Index/1/Default/3485/78",
);
register(
  ["CTET Paper I", "CTET Paper II"],
  "CTET · information bulletins by session",
  "https://ctet.nic.in/information-bulletin/",
);
register(
  ["CLAT UG"],
  "Consortium of NLUs · CLAT UG 2027 syllabus",
  "https://consortiumofnlus.ac.in/clat-2027/ug-syllabus.html",
);
register(
  ["CLAT PG"],
  "Consortium of NLUs · CLAT PG 2027 syllabus",
  "https://consortiumofnlus.ac.in/clat-2027/pg-syllabus.html",
);
register(
  ["UPSC Civil Services"],
  "UPSC · Civil Services 2026 notice",
  "https://upsc.gov.in/uploads/2026/05/Civil-Services-Preliminary-Examination-2026-Notice-E.pdf",
);
register(
  ["SSC CGL"],
  "SSC · CGL 2026 notice",
  "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf",
);
register(
  ["SSC CHSL"],
  "SSC · CHSL examination scheme",
  "https://ssc.gov.in/api/attachment/uploads/masterData/Static/CHSL.pdf",
);
register(
  ["SSC GD"],
  "SSC · Constable GD 2026 notice",
  "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_CTGD_2026.pdf",
);
register(
  ["SSC CPO"],
  "SSC · Sub-inspector 2026 notice",
  "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_CAPF_2026.pdf",
);
register(
  ["SSC Stenographer"],
  "SSC · Stenographer 2026 notice",
  "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_steno_2026.pdf",
);
register(
  ["SSC JE"],
  "SSC · JE 2025 notice",
  "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_je_2025.pdf",
);
register(
  ["IBPS PO"],
  "IBPS · PO/MT XVI notice",
  "https://www.ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XVI_Final_V1_30.06.2026.pdf",
);
register(
  ["SBI PO"],
  "SBI · PO 2026 notice",
  "https://sbi.bank.in/documents/77530/57941334/18062026_1_Detailed_Adv.2026.pdf/1f1a9532-8a2f-6e59-08a0-616d62a497b1?download=true&t=1781759726353&version=1.0",
);
register(
  ["IBPS Clerk CSA"],
  "IBPS · clerical cadre XVI notices",
  "https://www.ibps.in/index.php/clerical-cadre-xvi/",
);
register(
  [
    "IBPS SO",
    "IBPS SO IT Officer",
    "IBPS SO Law Officer",
    "IBPS SO Agriculture Field Officer",
    "IBPS SO HR Officer",
    "IBPS SO Marketing Officer",
    "IBPS Rajbhasha Adhikari",
  ],
  "IBPS · specialist officers XVI notice",
  "https://ibps.in/wp-content/uploads/Detailed-Notification-CRP-SPL-XVI_Final_V1_30.06.2026.pdf",
);
register(
  [
    "IBPS RRB Office Assistant",
    "IBPS RRB Officer",
    "IBPS RRB Officer Scale I",
    "IBPS RRB Officer Scale II",
    "IBPS RRB Officer Scale III",
  ],
  "IBPS · regional rural banks XV notices",
  "https://www.ibps.in/index.php/rural-bank-xv/",
);
register(
  ["CAIIB"],
  "IIBF · CAIIB 2026 syllabus",
  "https://www.iibf.org.in/documents/RulesSyllabus/2026/FlagshipCourses/60%20-%20CAIIB_24.07.25_Change_Final%20Website_23.02.2026.PDF",
);
register(
  ["IIBF Diploma in Banking and Finance"],
  "IIBF · DBF guide",
  "https://iibf.org.in/diploma-banking-finance",
);
register(
  ["IIBF AML and KYC"],
  "IIBF · AML and KYC 2026 syllabus",
  "https://iibf.org.in/documents/RulesSyllabus/2026/1002_AML_KYC_20042026.pdf",
);
register(
  ["IIBF Certified Credit Professional"],
  "IIBF · Certified Credit Professional 2026 syllabus",
  "https://www.iibf.org.in/documents/RulesSyllabus/2026/1005%20-%20CCP%20-%2020042026.pdf",
);
register(
  ["NISM Series V-A"],
  "NISM · mutual fund distributors curriculum",
  "https://certifications.nism.ac.in/NISMAOL/data/curriculum/mfd_curriculum.pdf",
);
register(
  ["NISM Series VIII"],
  "NISM · equity derivatives curriculum",
  "https://www.nism.ac.in/curriculum-equity-derivatives-certification-examination/",
);
register(
  ["NISM Series XV"],
  "NISM · research analyst examination circular",
  "https://www.nism.ac.in/circular/nism-certification-nism-series-xv-research-analyst-certification-examination-2025-dated-december-05-2025/",
);
register(
  ["NISM Series X-A"],
  "NISM · investment adviser level 1 curriculum",
  "https://www.nism.ac.in/curriculum-investment-adviser-level-1",
);
register(
  ["NISM Series X-B"],
  "NISM · investment adviser level 2 guide",
  "https://www.nism.ac.in/investment-advisors-level-2/",
);
register(
  ["RRB NTPC"],
  "RRB · NTPC undergraduate notice 07/2025",
  "https://www.rrbcdg.gov.in/uploads/2025/07-NTPCUG/072025NTPCUG-CEN.pdf",
);
register(
  ["RRB JE"],
  "RRB · junior engineer notice 05/2025",
  "https://www.rrbcdg.gov.in/uploads/2025/05-JE/052025JE-CEN.pdf",
);
register(
  ["Railway Group D"],
  "RRB · Level 1 notice 09/2025",
  "https://www.rrbcdg.gov.in/uploads/2025/09-LVL1/092025-CEN.pdf",
);
register(
  ["RRB ALP"],
  "RRB · assistant loco pilot notice 01/2026",
  "https://www.rrbcdg.gov.in/uploads/2026/01-ALP/012026ALP-CEN.pdf",
);
register(
  ["CA Foundation"],
  "ICAI · Foundation syllabus and papers",
  "https://www.icai.org/post/foundation-course",
);
register(
  ["CA Intermediate"],
  "ICAI · Intermediate syllabus",
  "https://www.icai.org/post/syllabus-nset-intermediate",
);
register(["CA Final"], "ICAI · Final syllabus", "https://www.icai.org/post/syllabus-nset-final");
register(
  ["ICAI CA Self-Paced Modules"],
  "ICAI · scheme of education and training",
  "https://www.icai.org/post/19126",
);
register(
  ["CMA Foundation", "CMA Intermediate", "CMA Final"],
  "ICMAI · CMA syllabus 2022 prospectus",
  "https://cdn.icmai.in/upload/students/Syllabus2022/CMA_Prospectus_Syllabus_2022.pdf",
);
register(
  ["Limited Insolvency Examination"],
  "IBBI · insolvency syllabus effective March 2023",
  "https://ibbi.gov.in/Syllabus-LIwef31march2023.pdf",
);
register(
  ["BPSC CCE"],
  "BPSC · combined examination syllabus",
  "https://bpsc.bihar.gov.in/wp-content/uploads/2025/01/Syllabus-CC-Exam-Updated.pdf",
);
register(
  ["TNPSC Group I", "TNPSC Group II", "TNPSC Group IV"],
  "TNPSC · syllabus directory",
  "https://www.tnpsc.gov.in/English/syllabus.html",
);
register(
  ["Kerala PSC KAS"],
  "Kerala PSC · KAS mains syllabus",
  "https://keralapsc.gov.in/sites/default/files/2020-08/syllabus-KAS-MAIN.pdf",
);
register(
  ["RPSC RAS"],
  "RPSC · state and subordinate services syllabus",
  "https://rpsc.rajasthan.gov.in/Static/Syllabus/091DDCE7-1661-4611-BCAC-C3B2971880E4.pdf",
);
register(["MPSC Rajyaseva"], "MPSC · syllabus directory", "https://www.mpsc.gov.in/examination_syllabus/18");
register(
  ["WBPSC WBCS"],
  "WBPSC · WBCS 2025 syllabus and scheme",
  "https://psc.wb.gov.in/Download?param1=20250425162408_S_S_WBCS2025.pdf&param2=advertisement",
);
register(
  ["BITSAT"],
  "BITS Pilani · admissions downloads",
  "https://admissions.bits-pilani.ac.in/FD/downloads/",
);
register(["VITEEE"], "VIT · VITEEE 2027 admissions guide", "https://viteee.vit.ac.in/");
register(
  ["COMEDK UGET"],
  "COMEDK · UGET 2026 notice",
  "https://www.comedk.org/index.php/about-uget-and-notification-2026",
);
register(["NATA"], "NATA · 2026 brochure", "https://nata.in/assets/pdf/nata-brochure.pdf");
register(["IIT JAM"], "IIT Kharagpur · JAM 2027 syllabi", "https://jam.iitkgp.ac.in/syllabus.html");
register(
  ["NIMCET"],
  "NIMCET · revised syllabus from 2026",
  "https://nimcet.admissions.nic.in/document/revised-syllabus-of-nimcet-2026-onwards/",
);
register(["IISER IAT"], "IISER · IAT 2027 guide", "https://iiseradmission.in/iat");
register(["NEST"], "NEST · examination information", "https://www.nestexam.in/?id=20");
register(["UCEED"], "IIT Bombay · UCEED 2027 syllabus", "https://www.uceed.iitb.ac.in/2027/syllabus.html");
register(["CEED"], "IIT Bombay · CEED 2027 guide", "https://www.ceed.iitb.ac.in/");
register(["AIBE"], "Bar Council · AIBE announcements", "https://www.allindiabarexamination.com/");
register(
  ["SRMJEEE"],
  "SRM · SRMJEEE 2026 syllabus",
  "https://webstor.srmist.edu.in/web_assets/downloads/2026/srmjeee-syllabus.pdf",
);
register(
  ["MH CET Law 3-year LLB", "MAH LLB CET"],
  "Maharashtra CET Cell · 3-year LLB 2026 brochure",
  "https://cetcell.mahacet.org/wp-content/uploads/2023/12/CET-IB-3-Years-LLB-_2026.pdf",
);
register(["TMUA"], "UAT UK · TMUA specification", "https://esat-tmua.ac.uk/about-the-tests/tmua-test/");
register(["ESAT"], "UAT UK · ESAT specification", "https://esat-tmua.ac.uk/about-the-tests/esat-test/");
register(
  ["TOLC-I"],
  "CISIA · TOLC-I structure and syllabus",
  "https://www.cisiaonline.it/en/tolc/tolc-i/structure-and-syllabus",
);
register(
  ["TOLC-E"],
  "CISIA · TOLC-E structure and syllabus",
  "https://www.cisiaonline.it/en/tolc/tolc-e/structure-and-syllabus",
);
register(
  ["AISSEE Class 6", "AISSEE Class 9"],
  "NTA · Sainik Schools admission bulletins",
  "https://exams.nta.nic.in/sainik-school-society/",
);
register(
  ["IOQM", "RMO", "INMO"],
  "HBCSE · mathematical olympiad stages",
  "https://olympiads.hbcse.tifr.res.in/stages-of-mathematical-olympiad/",
);
register(
  ["UPSC Engineering Services"],
  "UPSC · engineering services 2027 notice",
  "https://www.upsc.gov.in/uploads/2026/09/Notif-ESEP-2027-Engl-160926.pdf",
);
register(
  ["UPSC CDS"],
  "UPSC · CDS I 2027 notice",
  "https://www.upsc.gov.in/active-examinations/combined-defence-services-examination-i-2027/",
);
register(
  ["UPSC NDA & NA"],
  "UPSC · NDA and NA I 2027 notice",
  "https://cms.upsc.gov.in/active-examinations/national-defence-academy-and-naval-academy-examination-i-2027/",
);
register(
  ["UPSC CAPF AC"],
  "UPSC · CAPF 2026 notice",
  "https://www.upsc.gov.in/uploads/2026/07/ExamNotifi_CAPF_AC_Exam_2026_Eng_20022026.pdf",
);
register(
  ["UPSC Indian Forest Service"],
  "UPSC · forest service 2026 notice",
  "https://upsc.gov.in/uploads/2026/05/Indian-Forest-Service-Preliminary-Examination-2026-through-CSP-Examination-2026-Notice-E.pdf",
);
register(
  ["UPSC Indian Economic Service", "UPSC Indian Statistical Service"],
  "UPSC · economic and statistical services 2026 notice",
  "https://www.upsc.gov.in/uploads/2026/05/Indian-Economic-Service-Indian-Statistical-Service-Examination-2026-Notice-E.pdf",
);
register(
  ["UPSC Combined Medical Services"],
  "UPSC · medical services 2026 notice",
  "https://www.upsc.gov.in/uploads/2026/05/Combined-Medical-Services-Examination-2026-Notice-E.pdf",
);
register(
  ["AFCAT"],
  "AFCAT · examination scheme and syllabus",
  "https://afcat.edcil.co.in/assets/images/guidelines/download/afcatsektsyllabus.pdf",
);
register(
  ["SAT"],
  "College Board · SAT content domains",
  "https://satsuite.collegeboard.org/higher-ed-professionals/sat-validity/content-domains",
);
register(
  ["GRE General Test"],
  "ETS · GRE General Test structure",
  "https://www.ets.org/gre/test-takers/general-test/prepare/test-structure.html",
);
register(["GMAT"], "GMAC · GMAT exam content", "https://www.mba.com/exams/gmat-exam/about/exam-content");
register(
  ["ACT"],
  "ACT · exam sections and structure",
  "https://www.act.org/content/act/en/products-and-services/the-act/test-preparation/act-exam-sections-and-structure.html",
);
register(
  ["MCAT"],
  "AAMC · MCAT content outline",
  "https://students-residents.aamc.org/prepare-mcat-exam/whats-mcat-exam-pdf-outline",
);
register(["UCAT"], "UCAT · format and scoring", "https://www.ucat.ac.uk/about-ucat/test-format-and-scoring");
register(["UCAT ANZ"], "UCAT ANZ · test format", "https://www.ucat.edu.au/about-ucat-anz/test-format");
register(
  ["TOEFL"],
  "ETS · TOEFL iBT content",
  "https://www.ets.org/toefl/test-takers/ibt/about/content.html?version=after-jan-2026",
);
register(
  ["IELTS"],
  "IELTS · Academic test format",
  "https://www.ielts.org/take-a-test/test-types/ielts-academic-test",
);
register(
  ["PTE Academic"],
  "Pearson · PTE Academic guide",
  "https://www.pearsonpte.com/help-center/general-faqs/pte-academic/",
);
register(
  ["Goethe Zertifikat"],
  "Goethe-Institut · A1 practice materials",
  "https://www.goethe.de/en/m/spr/prf/ueb/pa1.html",
);
register(["JLPT"], "JLPT · level descriptions", "https://www.jlpt.jp/e/about/levelsummary.html");
register(
  ["DELF"],
  "France Éducation international · DELF A1",
  "https://www.france-education-international.fr/diplome/delf-tout-public/niveau-a1?langue=en",
);
register(
  ["Cambridge C1 Advanced"],
  "Cambridge · C1 Advanced format",
  "https://www.cambridgeenglish.org/exams-and-tests/qualifications/advanced/format/",
);
register(
  ["LSAT"],
  "LSAC · LSAT specifications",
  "https://www.lsac.org/lsat/register-lsat/accommodations/specifications-lsat-and-lsat-argumentative-writing",
);
register(["LNAT"], "LNAT · test format", "https://lnat.ac.uk/what-is-lnat/test-format/");
register(
  ["SQE1"],
  "SRA · SQE1 specification from September 2026",
  "https://sqe.sra.org.uk/docs/default-source/pdfs/sqe1-assessment-specification-%28from-1-september-2026%29.pdf",
);
register(
  ["USMLE Step 2 CK"],
  "USMLE · Step 2 CK outline",
  "https://www.usmle.org/exam-resources/step-2-ck-materials/step-2-ck-content-outline-specifications",
);
register(
  ["USMLE Step 1"],
  "USMLE · Step 1 outline",
  "https://www.usmle.org/exam-resources/step-1-materials/step-1-content-outline-and-specifications",
);
register(
  ["AP Calculus AB"],
  "College Board · AP Calculus AB course",
  "https://apcentral.collegeboard.org/courses/ap-calculus-ab",
);
register(
  ["AP Computer Science A"],
  "College Board · AP Computer Science A course and exam",
  "https://apcentral.collegeboard.org/media/pdf/ap-computer-science-a-course-and-exam-description.pdf",
);
register(
  ["PMP"],
  "PMI · PMP examination content outline",
  "https://www.pmi.org/-/media/pmi/documents/public/pdf/certifications/new-pmp-examination-content-outline-2026.pdf",
);
register(
  ["CFA Level I"],
  "CFA Institute · Level I topics",
  "https://www.cfainstitute.org/programs/cfa-program/candidate-resources/level-i-exam",
);
register(
  ["CFA Level II"],
  "CFA Institute · Level II topics",
  "https://www.cfainstitute.org/programs/cfa-program/candidate-resources/level-ii-exam",
);
register(
  ["CFA Level III"],
  "CFA Institute · Level III topics",
  "https://www.cfainstitute.org/programs/cfa-program/candidate-resources/level-iii-exam",
);
register(
  ["FRM Part I", "FRM Part II"],
  "GARP · FRM study guides",
  "https://www.garp.org/frm/study-materials",
);
register(
  ["Cambridge IGCSE"],
  "Cambridge · IGCSE subjects",
  "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-upper-secondary/cambridge-igcse/subjects/",
);
register(
  ["Cambridge International AS & A Level"],
  "Cambridge · AS and A Level subjects",
  "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-advanced/cambridge-international-as-and-a-levels/subjects/",
);
register(
  ["IB Diploma"],
  "IB · Diploma curriculum",
  "https://ibo.org/programmes/diploma-programme/curriculum/",
);
register(
  ["GCSE"],
  "England · GCSE subject content",
  "https://www.gov.uk/government/collections/gcse-subject-content",
);
register(
  ["A levels"],
  "England · AS and A level subject content",
  "https://www.gov.uk/government/collections/gce-as-and-a-level-subject-content",
);
register(
  ["Leaving Certificate"],
  "Ireland · senior cycle curriculum",
  "https://www.curriculumonline.ie/senior-cycle/curriculum/",
);
register(
  ["PLAB 1"],
  "GMC · PLAB and MLA content map",
  "https://www.gmc-uk.org/education/medical-licensing-assessment/plab-and-the-mla",
);
register(
  ["STEP Mathematics"],
  "OCR · STEP 2026 specification",
  "https://www.ocr.org.uk/Images/696329-step-specification-2026.pdf",
);
register(
  ["EPSO reasoning tests"],
  "EU Careers · AD reasoning test examples",
  "https://selection.eu-careers.europa.eu/en/sample-tests/reasoning-tests-ad",
);
register(
  ["VWO eindexamen"],
  "Examenblad · VWO Dutch 2027",
  "https://www.examenblad.nl/2027/onderwerpen/vakspecifieke-informatie-nederlands-vwo",
);
register(
  ["HSC NSW"],
  "NSW · secondary curriculum",
  "https://curriculum.nsw.edu.au/use-the-curriculum/learn-about-nsw-curriculum/explore-7-12-course-types/types-of-courses",
);
register(
  ["VCE"],
  "VCAA · VCE study designs",
  "https://www.vcaa.vic.edu.au/curriculum/vce-curriculum/vce-study-designs/vce-study-designs",
);
register(
  ["HKDSE"],
  "HKEAA · HKDSE subject information",
  "https://www.hkeaa.edu.hk/en/hkdse/assessment/subject_information/category_a_subje",
);
register(["PSLE"], "SEAB · PSLE 2026 formats", "https://www.seab.gov.sg/psle/psle-formats-examined-in-2026/");
register(
  ["Singapore GCE A-Level"],
  "SEAB · 2026 school candidate syllabi",
  "https://www.seab.gov.sg/gce-a-level/a-level-syllabuses-examined-for-school-candidates-2026/",
);
register(
  ["Matriculation examination Finland"],
  "Finland · matriculation examination guide",
  "https://www.ylioppilastutkinto.fi/en/information-services/information-about-matriculation-examination/what-matriculation-examination",
);
register(
  ["Baccalauréat général"],
  "Éduscol · final examinations",
  "https://eduscol.education.gouv.fr/5706/les-epreuves-terminales-du-baccalaureat-general",
);
register(
  ["Matura Poland"],
  "CKE · Matura subject guides",
  "https://cke.gov.pl/egzamin-maturalny/egzamin-maturalny-w-formule-2023/informatory/",
);
register(
  ["Matura Austria"],
  "Austria · SRDP practice resources",
  "https://www.matura.gv.at/srdp/uebungsangebote-zur-srdp",
);
register(
  ["EGE"],
  "FIPI · EGE specifications and examples",
  "https://fipi.ru/ege/demoversii-specifikacii-kodifikatory",
);
register(
  ["YKS"],
  "ÖSYM · YKS 2026 guide",
  "https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu",
);
register(
  ["Suneung"],
  "KICE · subject selection and scope",
  "https://csatcdn.kice.re.kr/resources/pdf/guideline.pdf",
);
register(
  ["ENEM"],
  "INEP · ENEM reference matrices",
  "https://www.gov.br/inep/pt-br/centrais-de-conteudo/acervo-linha-editorial/publicacoes-institucionais/avaliacoes-e-exames-da-educacao-basica/matrizes-de-referencia-enem",
);
register(
  ["KCSE"],
  "KNEC · KCSE 2024 regulations",
  "https://www.knec.ac.ke/wp-content/uploads/2026/01/KCSE_Regulations_2024.pdf",
);
register(
  ["UTME"],
  "JAMB · Use of English syllabus",
  "https://ibass.jamb.gov.ng/static/media/Use%20of%20English.d103d53b91e0ef776e71.pdf",
);
register(
  ["CSS Pakistan"],
  "FPSC · CSS syllabus from 2016",
  "https://www.fpsc.gov.pk/assets/media/2024-10-22-01-45-26-Syllabus_for_CE-2016_and_onwards.pdf",
);
register(["HSK"], "Chinese Tests · HSK level guide", "https://www.chinesetest.cn/HSK?lang=en");
register(
  ["TestDaF"],
  "TestDaF · digital test assessment",
  "https://www.testdaf.de/de/teilnehmende/der-digitale-testdaf/auswertung-des-digitalen-testdaf/",
);
register(
  ["NIOS Class 10"],
  "NIOS · secondary course materials",
  "https://rcbengaluru.nios.ac.in/secondary-courses-material.html",
);
register(
  ["NIOS Class 12"],
  "NIOS · senior secondary course materials",
  "https://rcpune.nios.ac.in/page/senior-secondary-courses-material.html",
);
register(["NMAT"], "GMAC · NMAT guide", "https://www.mba.com/exams/nmat/about");
register(["SNAP"], "Symbiosis · SNAP 2026 syllabus", "https://www.snaptest.org/snap-exam-syllabus");
register(["MAT"], "AIMA · MAT examination information", "https://mat.aima.in/");
register(["XAT"], "XLRI · XAT 2027 overview", "https://xatonline.in/assets/pdf/xat-2027-overview.pdf");
register(["JEST"], "JEST · screening test information", "https://www.jest.org.in/");
register(
  ["NIFT BDes", "NIFT MDes"],
  "NIFT · 2026 bulletin",
  "https://nift.ac.in/chennai/sites/default/files/2026-08/NTA-Information-Bulletin-2026_0.pdf",
);
register(
  ["NID DAT MDes"],
  "NID · MDes 2027–28 admissions handbook",
  "https://www.admissions.nid.edu/NIDA2027/download/MDES_AdmissionsHandbook2027-28.pdf",
);
register(
  ["NID DAT BDes"],
  "NID · BDes integrated pathway 2027–28 handbook",
  "https://admissions.nid.edu/NIDA2027MP/download/BDES_IntegratedPathway_AdmissionsHandbook2027_28.pdf",
);
register(
  ["NCHM JEE"],
  "NTA · NCHM JEE overview",
  "https://exams.nta.nic.in/about-department/introduction-nchm-jee/",
);
register(["GUJCET"], "GSEB · GUJCET bulletin portal", "https://gujcet.gseb.org/");
register(
  ["MHT CET"],
  "Maharashtra CET Cell · MHT CET 2026 brochure",
  "https://cetcell.mahacet.org/wp-content/uploads/2023/12/MHT-CET-2026-Information-Brochure-Updated-on-10.02.2026.pdf",
);
register(
  ["MAH MBA CET"],
  "Maharashtra CET Cell · MBA 2026 brochure",
  "https://cetcell.mahacet.org/wp-content/uploads/2023/12/MAH-MBA-MMS-CET-2026-Information-Brochure.pdf",
);
register(
  ["MH CET Law 5-year LLB"],
  "Maharashtra CET Cell · 5-year LLB 2026 brochure",
  "https://cetcell.mahacet.org/wp-content/uploads/2023/12/Final_CET-IB-LLB-5-Yrs_2026.pdf",
);
register(
  ["KEAM"],
  "Kerala CEE · KEAM 2026 prospectus",
  "https://cee.kerala.gov.in/keamonline2026/pdf/Prospectus.pdf",
);
register(
  ["AP EAPCET"],
  "APSCHE · AP EAPCET 2026 guide",
  "https://cets.apsche.ap.gov.in/eapcet/Eapcet/EAPCET_Homepage.aspx",
);
register(["OJEE"], "OJEE · 2026 syllabus", "https://ojee.nic.in/document/syllabus-for-ojee-2026/");
register(
  ["ICAR AIEEA PG", "ICAR AICE JRF SRF"],
  "NTA · ICAR examination bulletins",
  "https://exams.nta.nic.in/icar/",
);
register(
  ["RBI Grade B DEPR"],
  "RBI · DEPR 2026 information (Hindi)",
  "https://rbi.org.in/hindi1/Upload/content/PDFs/01DEPRCadreHindi_15072026.pdf",
);
register(
  ["RBI Grade B"],
  "RBI · Grade B 2025 notice (Hindi)",
  "https://www.rbi.org.in/hindi1/Upload/content/PDFs/GradeB10092025_AP2.pdf",
);
register(
  ["Rajasthan Judicial Service"],
  "Rajasthan High Court · civil judge examination scheme",
  "https://hcraj.nic.in/hcraj/recruitment/Scheme-cjc-15.pdf",
);
register(
  ["UP PCS J"],
  "UPPSC · civil judge 2026 notice",
  "https://uppsc.up.nic.in/OuterPages/View_Enclosure.aspx?FID=953&ID=406&flag=H",
);
register(
  ["Bihar Judicial Service"],
  "BPSC · judicial services syllabus",
  "https://bpsc.bihar.gov.in/wp-content/uploads/2025/01/Syllabus-Judicial-Examination.pdf",
);
register(
  ["UKPSC PCS"],
  "UKPSC · combined civil services scheme",
  "https://psc.uk.gov.in/public/uploads/recruitment/1597460630.pdf",
);
register(
  ["HPPSC HPAS"],
  "HPPSC · administrative service syllabus",
  "https://hppsc.hp.gov.in/CommonControls/CMSFileView?qs=oeMK915q2HkdpWSZ%2B0aaIFmLDoF0cTjGvKykbXugJ5FH4sUacllacc2tVTqmc5dhtLt8DxmjRLkeqPbC80IsVr77LQrL%2Bd5CeBEqUCZHi%2Bw%3D",
);
register(
  ["APPSCCE"],
  "Arunachal Pradesh PSC · combined examination syllabus",
  "https://appsc.gov.in/upload/files/RECINS001/APPSCCE-NEW-SYLLABI.pdf",
);
register(
  ["TGPSC Group II"],
  "Telangana PSC · Group II scheme and syllabus",
  "https://websitenew.tgpsc.gov.in/preview/RElSRUNUUkVDUlVJVE1FTlROT1RJLzIwMjItR1JPVVAtSUlfMjBTRVJWSUNFUy1OT1RJRk5fMjBGSU5BTDIwMjIxMjI5MjM0NzQxMjAyMzAxMTgxMDI2MjgucGRmr95v17a0y2d8i13v",
);
register(
  ["AP LAWCET", "AP PGLCET"],
  "APSCHE · law entrance 2026 booklet",
  "https://cets.apsche.ap.gov.in/LAWCET/PDF/APLAWCET2026_IntructionsBooklet_V2.pdf",
);
register(
  ["KLEE"],
  "Kerala CEE · five-year law 2026 prospectus",
  "https://cee.kerala.gov.in/llb5online2026/pdf/Prospectus.pdf",
);
register(["SLAT"], "Symbiosis · SLAT 2027 test structure", "https://www.slat-test.org/structure.php");
register(["GAMSAT"], "ACER · GAMSAT preparation guide", "https://gamsat.acer.org/preparation");
register(
  ["HPAT Ireland"],
  "ACER · HPAT Ireland test booklet",
  "https://hpat-ireland.acer.org/files/HPAT-Ireland-Information-Booklet.pdf?1698883776=",
);
register(
  ["Uniform Bar Examination"],
  "NCBE · NextGen UBE overview",
  "https://www.ncbex.org/exams/nextgen/about-nextgen",
);
register(
  ["TestAS"],
  "TestAS · assessment guide",
  "https://www.testas.de/en/participants/my-testas/faq/faq-general",
);
register(
  ["TMS"],
  "TMS · information brochure",
  "https://www.tms-info.org/wp-content/uploads/informationsbroschuere_tms.pdf",
);
register(
  ["MedAT-H"],
  "MedAT-H · test contents",
  "https://www.medizinstudieren.at/der-aufnahmetest-medat/testinhalte/testinhalte-humanmedizin/",
);
register(
  ["EMS medical aptitude"],
  "Swissuniversities · EMS 2026 assessment report",
  "https://www.swissuniversities.ch/fileadmin/swissuniversities/Dokumente/Lehre/Medizin/2026_Berichterstattung_Medizinzulassung_EMS_f.pdf",
);
register(
  ["International UAS Exam"],
  "UAS Finland · entrance exam sections",
  "https://www.uasinfo.fi/international-uas-exam/",
);
register(
  ["KPSS"],
  "ÖSYM · KPSS 2026 degree-level guide",
  "https://www.osym.gov.tr/2026kpss-lisans-kilavuz-ve-basvuru-bilgileri",
);
register(
  ["ALES"],
  "ÖSYM · ALES 2026 third session guide",
  "https://www.osym.gov.tr/2026-ales3-kilavuz-ve-basvuru-bilgileri",
);
register(["NMT"], "Ukraine · NMT 2026 guide", "https://testportal.gov.ua/osnovne-pro-nmt-2026/");
register(
  ["Državna matura"],
  "NCVVO · 2026–27 exam catalogues",
  "https://www.ncvvo.hr/ispitni-katalozi-za-drzavnu-maturu-2026-2027/",
);
register(["Splošna matura"], "RIC · Matura subject guides", "https://www.ric.si/splosna-matura/predmeti/");
register(
  ["Matriculation Certificate"],
  "MATSEC · syllabus directory",
  "https://www.um.edu.mt/matsec/syllabi/",
);
register(
  ["Ontario Secondary School Literacy Test"],
  "EQAO · literacy test framework",
  "https://www.eqao.com/the-assessments/osslt/",
);
register(
  ["NCEA"],
  "NZQA · 2027 assessment specifications",
  "https://www2.nzqa.govt.nz/ncea/subjects/select-subject/2027-assessment-specifications/",
);
register(
  ["EJU"],
  "JASSO · Japan and the World syllabus",
  "https://www.jasso.go.jp/en/ryugaku/eju/examinee/syllabus/japan_theworld.html",
);
register(
  ["Common Test for University Admissions"],
  "National Center · Common Test subject list",
  "https://www.dnc.ac.jp/albums/abm.php?d=2115&f=abm00017511.pdf&n=07_%EF%BC%88%E8%B3%87%E6%96%99%EF%BC%97%EF%BC%89%E4%BB%A4%E5%92%8C9%E5%B9%B4%E5%BA%A6%E5%A4%A7%E5%AD%A6%E5%85%A5%E5%AD%A6%E5%85%B1%E9%80%9A%E3%83%86%E3%82%B9%E3%83%88%E5%AE%9F%E6%96%BD%E5%A4%A7%E7%B6%B1.pdf",
);
register(
  ["STPM"],
  "MPM · STPM scheme and regulations",
  "https://www.mpm.edu.my/images/dokumen/calon-peperiksaan/stpm/Peraturan_dan_skema/Peraturan_dan_Skema_STPM_2026_KEMASKINI_2182026.pdf",
);
register(["UTBK SNBT"], "SNPMB · UTBK general information", "https://snpmb.id/utbk-snbt/informasi-umum");
register(
  ["UPCAT"],
  "University of the Philippines · UPCAT subtests",
  "https://upcat.up.edu.ph/htmls/aboutupcat.html",
);
register(
  ["MDCAT"],
  "PMDC · 2026 exam and syllabus notice",
  "https://www.pmdc.pk/Documents/Others/Public%20Notice%20Regarding%20MDCAT-2026%20Date%20Announcement.pdf",
);
register(["EXANI-II"], "Ceneval · EXANI-II structure", "https://ceneval.edu.mx/examenes-ingreso-exani_ii/");
register(
  ["Saber 11"],
  "ICFES · Saber 11 orientation guide",
  "https://www.icfes.gov.co/evaluaciones-icfes/saber-11/guia-de-orientacion-examen-saber-11/",
);
register(["National Benchmark Tests"], "NBT · assessment areas", "https://www.nbt.ac.za/node/27");
register(
  ["Erasmus Mundus application"],
  "European Commission · joint master’s application guide",
  "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters",
);
register(
  ["Gaokao"],
  "China · National and provincial examples, 2024",
  "https://english.www.gov.cn/news/202406/07/content_WS6662aefac6d0868f4e8e7e8f.html",
);
register(
  ["Abitur"],
  "KMK · Upper secondary qualification",
  "https://www.kmk.org/en/bildungsministerkonferenz/vertiefende-bildungsinhalte/educational-paths-and-qualifications/upper-secondary-level-gymnasiale-oberstufe-and-abitur.html",
);
register(
  ["Delhi Judicial Service"],
  "Delhi High Court · Rules, February 2026",
  "https://www.delhihighcourt.nic.in/files/2026-02/notifications-and-practice-directions/djs_rules_as_on_09.02.2026_1.pdf",
);
register(
  ["JAIIB"],
  "IIBF · JAIIB syllabus and regulations",
  "https://www.iibf.org.in/jaiib-junior-associate-IIBF",
);
register(
  ["CS Executive", "CS Professional"],
  "ICSI · syllabus 2022",
  "https://www.icsi.edu/academic-portal/new-syllabus-2022/icsi-new-syllabus-2022/",
);
register(
  ["NEET PG"],
  "NBEMS · NEET PG bulletins by session",
  "https://natboard.edu.in/viewnbeexam?exam=neetpg",
);
register(
  ["NEET MDS"],
  "NBEMS · NEET MDS bulletins by session",
  "https://natboard.edu.in/viewnbeexam?exam=neetmds",
);
register(
  ["NEET SS"],
  "NBEMS · NEET SS bulletins by session",
  "https://natboard.edu.in/viewnbeexam?exam=neetss",
);
register(["GPAT"], "NBEMS · GPAT bulletins by session", "https://natboard.edu.in/viewnbeexam?exam=gpat");
register(["FMGE"], "NBEMS · FMGE bulletins by session", "https://natboard.edu.in/viewnbeexam?exam=fmge");
