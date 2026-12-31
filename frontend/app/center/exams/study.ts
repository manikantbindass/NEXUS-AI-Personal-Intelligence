import type { Kit } from "./exercises";
import type { Question } from "./papers";

export function school(k: Kit): Question[] {
  const {
    e,
    a,
    b,
    c,
    n,
    seed,
    mc,
    calc,
    written,
    linear,
    sequence,
    ratio,
    average,
    geometry,
    english,
    rate,
    probability,
    quad,
    energy,
    circuit,
    waves,
    chem,
    atoms,
    biology,
    derivative,
    integral,
    evidence,
  } = k;
  const year = Number(e.name.match(/Class (\d+)/)?.[1]);
  const perBox = 4 + (seed % 81);
  const division = calc(
    "Whole numbers",
    `A class packs ${perBox * b + c} pencils into boxes of ${b}. How many full boxes can it make?`,
    perBox,
    `Divide by ${b}. Multiplication gives ${perBox} × ${b} = ${perBox * b}, leaving ${c}. The remainder is smaller than one box, so it cannot make another full box.`,
  );
  const fraction = calc(
    "Fractions",
    `A shelf has ${a * b} books. One in every ${a} is a dictionary. How many books are not dictionaries?`,
    (a - 1) * b,
    `Divide ${a * b} by ${a} to count ${b} dictionaries. Subtract that number from the total. The remaining ${(a - 1) * b} are the requested complement.`,
  );
  const plant = mc(
    "Plant science",
    `A class gives ${2 * n} similar seedlings equal water and soil. Half receive more light. Which measurement best compares their growth over ${a} weeks?`,
    "Change in height of each plant",
    ["Water supplied on day one", "Number of pots", "Initial height alone"],
    "Growth involves a change over time. Subtract each starting height from its final height and compare average gains. A final height alone can reflect a head start.",
  );
  const story = written(
    "Source analysis",
    `A newspaper describes a festival with ${n} visitors. A diary written that day says it felt empty. Can both accounts be accurate?`,
    "Yes. A total for the day can coexist with low attendance at one moment.",
    "Identify which time interval each source describes. A diary reports one person's experience. Check time-stamped attendance records before deciding whether the statements conflict.",
  );
  if (/IOQM|RMO|INMO/.test(e.name)) {
    const proof = written(
      "Divisibility",
      `Prove that the product of any ${a} consecutive positive integers is divisible by ${a} factorial.`,
      "The quotient is a binomial coefficient, hence an integer.",
      `Let the greatest number be m. Dividing the product by ${a}! gives the number of unordered selections of ${a} objects from m. Each selection has exactly ${a}! orderings, proving the divisibility.`,
      true,
    );
    const odd = written(
      "Parity",
      `Can ${2 * a + 1} odd integers sum to ${2 * b}? Justify.`,
      "No. The sum has odd parity.",
      `Each odd integer contributes one modulo two. Their sum leaves remainder one because ${2 * a + 1} is odd, whereas ${2 * b} leaves remainder zero.`,
    );
    return [proof, odd, k.combinations, quad, geometry, probability];
  }
  if (/Humanities/.test(e.name)) return [story, evidence, english, k.scale, rate, k.logic];
  if (/JNVST|Navodaya|AISSEE|NMMS|PSLE/.test(e.name))
    return [year === 9 ? linear : division, sequence, english, ratio, geometry, k.logic];
  if (year === 6) return [division, fraction, plant, english, story, geometry];
  if (year === 7) return [fraction, rate, plant, linear, english, average];
  if (year === 8) return [linear, geometry, plant, k.scale, ratio, story];
  if (year === 9) return [energy, atoms, waves, linear, average, english];
  if (year === 10 || /GCSE/.test(e.name)) return [quad, circuit, biology, probability, english, atoms];
  if (year === 11)
    return [energy, chem, atoms, k.combinations, quad, /Science/.test(e.name) ? waves : english];
  if (year === 12)
    return [derivative, integral, circuit, chem, biology, /Science/.test(e.name) ? probability : english];
  const lang = written(
    "Argument",
    `A school of ${200 + (seed % 1841)} pupils plans to extend every day by ${b} minutes for reading. Give a reasoned recommendation using one counterargument.`,
    "Trial the extra reading time but track attendance and fatigue before extending the policy.",
    "A claim about literacy requires a measure such as comprehension on comparable passages. Extra minutes alone do not show progress. Address the trade-off with rest or travel and propose a check after the trial.",
    true,
  );
  return [
    lang,
    seed % 2 ? quad : linear,
    seed % 3 ? biology : waves,
    english,
    seed % 2 ? evidence : story,
    seed % 3 ? probability : geometry,
  ];
}
export function research(k: Kit): Question[] {
  const { e, a, b, c, x, n, seed, mc, calc, written, stats, evidence, probability } = k;
  const size = 100 + (seed % 4281);
  const attrition = calc(
    "Study design",
    `A cohort enrols ${100 * size} participants. Exactly ${a}% withdraw and ${b} further responses are unusable. How many remain for analysis?`,
    (100 - a) * size - b,
    `Withdrawals number ${a * size}. Subtract both disjoint losses from the starting cohort. This leaves ${(100 - a) * size - b} observations. Check whether losses differ by group before generalising.`,
  );
  const design = mc(
    "Causal inference",
    `Among ${n} volunteers those who chose coaching scored ${c} more points on average. What most directly threatens a causal claim?`,
    "Self-selection into coaching",
    ["The use of points", "The direction of the score scale", "The order of the columns"],
    "Prior attainment or motivation could affect both opting in and the final score. Comparing self-selected groups cannot isolate coaching. Random allocation would address this source of bias in expectation.",
  );
  const variable = mc(
    "Measurement",
    `${b} participants each answer ${a} items. Responses range from strongly disagree to strongly agree. What level is one response before scoring?`,
    "Ordinal",
    ["Ratio", "Unordered nominal", "Interval by definition"],
    "The categories have a natural order. Equal gaps between adjacent categories have not been established. Numbering them would preserve order but would not prove equal spacing.",
  );
  const defend = written(
    "Oral defence",
    `A replication finds an effect of ${c} points instead of ${a + c} in the first study. Explain how to judge compatibility.`,
    "Compare estimates on the same scale and quantify uncertainty in their difference.",
    "Confirm that outcomes and populations are comparable. Estimate the difference with an interval accounting for any dependence. Different point estimates alone do not establish conflicting results.",
  );
  const ethics = written(
    "Research ethics",
    `A dataset contains ${x} unnamed records, each with town, age and a rare occupation. Identify a privacy risk and propose a reduction.`,
    "Distinctive combinations can identify individuals. Group ages and suppress rare combinations.",
    "Removing names leaves indirect identifiers. Inspect small cells, reduce unnecessary detail and reassess identifiability before sharing. Restrict access if detailed records are essential.",
    true,
  );
  if (/Erasmus/.test(e.name)) {
    const motivation = written(
      "Statement of purpose",
      `An applicant completed a survey of ${x} learners. Connect that experience to a course in research design.`,
      "Describe a sampling limitation and identify a method the course would let you apply.",
      "A concrete gap explains the choice of course. For example, convenience sampling may exclude remote learners. Propose stratification and explain how you would evaluate coverage.",
      true,
    );
    return [motivation, design, evidence, ethics, defend, attrition];
  }
  if (/NET|JRF|eligibility test/.test(e.name))
    return [design, attrition, variable, probability, evidence, stats];
  return [
    design,
    variable,
    attrition,
    /practical|coursework/.test(e.name) ? stats : evidence,
    ethics,
    defend,
  ];
}

export function medicine(k: Kit): Question[] {
  const {
    e,
    a,
    b,
    c,
    seed,
    mc,
    calc,
    biology,
    chem,
    atoms,
    energy,
    logic,
    evidence,
    rate,
    average,
    probability,
  } = k;
  const cohort = 15 + (seed % 89);
  const sensitivity = calc(
    "Diagnostic statistics",
    `In a simulated dataset of ${cohort * 100} confirmed cases a test misses ${cohort * a}. What is its sensitivity as a percentage?`,
    100 - a,
    `True positives equal ${cohort * (100 - a)}. Sensitivity divides that by all ${cohort * 100} actual cases and multiplies by 100. Specificity would require data from people without the condition.`,
    "%",
  );
  const specificity = calc(
    "Screening",
    `Among ${b * 100} known negatives, ${b * c} are false positives. Find specificity as a percentage.`,
    100 - c,
    `There are ${b * (100 - c)} true negatives. Divide this by all ${100 * b} known negatives and multiply by 100. Dividing by all positive tests answers a different question.`,
    "%",
  );
  const boundary = mc(
    "Professional judgement",
    `A classmate asks to read ${a} identifiable records for a presentation without permission. What is the most appropriate response?`,
    "Decline and ask the supervisor about approved teaching materials",
    ["Send images privately", "Omit only the first names", "Allow access for a few minutes"],
    "The purpose does not confer permission. Even short access discloses information and partial names may still identify someone. A supervisor can direct the student to authorised material.",
  );
  const physiology = mc(
    "Physiology",
    "Which vessel normally carries oxygenated blood directly from the lungs to the left atrium?",
    "Pulmonary vein",
    ["Pulmonary artery", "Aorta", "Vena cava"],
    "Trace pulmonary circulation. Blood passes the lung capillaries and returns to the left atrium through pulmonary veins. The pulmonary artery carries blood in the opposite direction.",
  );
  const dental = calc(
    "Dental anatomy",
    "In a simplified adult dentition each quadrant has two incisors, one canine, two premolars and three molars. With all third molars absent how many teeth remain?",
    28,
    "Start with eight teeth per quadrant across four quadrants. One third molar is absent in each quadrant. Subtract four from 32 to obtain 28.",
  );
  const dilution = calc(
    "Concentration",
    `A solution contains ${a * b} g of sugar in ${b} litres. Water is added to bring total volume to ${a * b} litres. What is the final concentration in g/L?`,
    1,
    `Only the volume changes. Divide the conserved mass of ${a * b} grams by the final ${a * b} litres. Using the initial volume gives ${a} g/L, before dilution.`,
  );
  if (/UCAT|HPAT|EMS medical|TMS/.test(e.name))
    return [evidence, logic, rate, average, k.sequence, /UCAT/.test(e.name) ? boundary : k.geometry];
  if (/Dental|MDS|DAT/.test(e.name)) return [dental, physiology, biology, chem, k.geometry, sensitivity];
  if (/Pharmacy|GPAT|NIPER/.test(e.name)) return [dilution, chem, atoms, sensitivity, biology, probability];
  if (/Nursing|NORCET/.test(e.name)) return [physiology, boundary, sensitivity, biology, logic, rate];
  if (/USMLE|PLAB|MCCQE|FMGE|NEET|INI |MIR|LEK|Medical Services|AIAPGET/.test(e.name))
    return [physiology, sensitivity, biology, specificity, boundary, evidence];
  return [biology, chem, energy, physiology, /MCAT|GAMSAT/.test(e.name) ? evidence : atoms, sensitivity];
}
