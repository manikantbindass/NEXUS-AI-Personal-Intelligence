import type { Exam } from "./catalog";

export type Kind = "MCQ" | "Multiple" | "Numerical" | "Short" | "Descriptive";
export type Question = {
  kind: Kind;
  topic: string;
  prompt: string;
  options: string[];
  key: string;
  why: string;
};
export type Paper = { label: string; questions: Question[] };
const choice = (topic: string, prompt: string, options: string, key: string, why: string): Question => ({
  kind: key.length > 1 ? "Multiple" : "MCQ",
  topic,
  prompt,
  options: options.split("|"),
  key,
  why,
});
const response = (kind: Kind, topic: string, prompt: string, key: string, why = ""): Question => ({
  kind,
  topic,
  prompt,
  key,
  why,
  options: [],
});

// Original, compact exercises. These never reproduce a publisher's question bank.
const physics = choice(
  "Mechanics",
  "A 2 kg cart starts from rest under a net force of 6 N. How far does it move in 4 s if the force is constant?",
  "12 m|24 m|36 m|48 m",
  "B",
  "Acceleration is 3 m/s². Use half the acceleration times time squared.",
);
const mole = choice(
  "Stoichiometry",
  "What amount of oxygen gas reacts completely with 6 mol of hydrogen gas to form water?",
  "1.5 mol|2 mol|3 mol|6 mol",
  "C",
  "The balanced equation uses two molecules of hydrogen per molecule of oxygen.",
);
const optics = choice(
  "Optics",
  "An object is placed twice the focal length from a thin converging lens. The image is…",
  "Real and equal in size|Virtual and enlarged|Real and enlarged|Virtual and diminished",
  "A",
  "At twice the focal length, the image distance equals the object distance. Magnification is −1.",
);
const chemical = choice(
  "Periodicity",
  "Which species has the smallest ionic radius? All four have ten electrons.",
  "O²⁻|F⁻|Na⁺|Mg²⁺",
  "D",
  "For the same electron count, the greater nuclear charge pulls the electrons closer.",
);
const algebra = choice(
  "Algebra",
  "The roots of x² − 7x + 8 = 0 are a and b. Find a² + b².",
  "17|25|33|49",
  "C",
  "Use (a + b)² − 2ab = 49 − 16.",
);
const genes = choice(
  "Genetics",
  "One parent is Aa and the other aa at a single locus. What fraction of offspring is expected to be heterozygous?",
  "0|1/4|1/2|3/4",
  "C",
  "The first parent transmits A half the time. The second always transmits a.",
);
const cells = choice(
  "Cell biology",
  "Which structure directly synthesises a polypeptide by reading mRNA?",
  "Golgi apparatus|Ribosome|Lysosome|Centriole",
  "B",
  "Ribosomes translate the sequence of codons into a chain of amino acids.",
);
const plant = choice(
  "Plant physiology",
  "Which tissue carries most water from roots to leaves in a flowering plant?",
  "Xylem|Phloem|Epidermis|Cork",
  "A",
  "Water moves through the conducting cells of xylem along a water potential gradient.",
);
const ecology = choice(
  "Ecology",
  "A population doubles every three years under constant conditions. Starting from 50, how many individuals are expected after nine years?",
  "150|200|300|400",
  "D",
  "Three doublings multiply the population by eight.",
);
const data = choice(
  "Data interpretation",
  "A branch processed 320 requests in June and 400 in July. What was the percentage increase?",
  "20%|25%|40%|80%",
  "B",
  "The increase is 80. Divide by the initial 320, then multiply by 100.",
);
const logic = choice(
  "Reasoning",
  "All verified files are stamped. No stamped file is pending. Which conclusion must follow?",
  "All stamped files are verified|All pending files are verified|No verified file is pending|Some verified files are pending",
  "C",
  "A verified file must be stamped and therefore cannot be pending.",
);
const english = choice(
  "English",
  "Choose the verb that completes the sentence. Each of the reports ___ a date.",
  "have|are having|were having|has",
  "D",
  "The subject is the singular pronoun 'each'.",
);
const banking = choice(
  "Banking",
  "Which term describes the interest rate at which the RBI lends overnight liquidity to banks against eligible collateral under the liquidity adjustment facility?",
  "Policy repo rate|Cash reserve ratio|Statutory liquidity ratio|Coupon rate",
  "A",
  "A repo is a collateralised transaction. The two reserve ratios measure required holdings.",
);
const essay = response(
  "Descriptive",
  "Essay",
  "Write 150–200 words on how a bank can expand digital access without excluding customers with limited connectivity.",
  "Identify an access barrier, weigh two solutions and conclude with a practical recommendation.",
  "Check organisation, evidence, grammar and whether your conclusion follows from the argument.",
);
const comprehension = response(
  "Short",
  "Comprehension",
  "A branch added assisted kiosks. Average wait time fell, but complaints rose among first-time users. In two sentences, explain why the figures can coexist.",
  "Averages can improve while a smaller group struggles. New users may need staff guidance even if routine transactions are faster.",
  "Separate the observed trend from a possible explanation.",
);
const bank = [data, logic, english, banking, comprehension, essay];
const main = [
  physics,
  response(
    "Numerical",
    "Electricity",
    "A 6 ohm and a 3 ohm resistor are connected in parallel across 12 V. Enter the total current in amperes.",
    "6",
    "Add the branch currents of 2 A and 4 A.",
  ),
  mole,
  chemical,
  algebra,
  response(
    "Numerical",
    "Calculus",
    "For f(x) = x³ − 3x, enter the slope of the tangent at x = 2.",
    "9",
    "Evaluate 3x² − 3 at x = 2.",
  ),
];
const advanced = [
  choice(
    "Mechanics",
    "A particle moves on a line with position x(t) = t³ − 3t² in metres for 0 ≤ t ≤ 3 seconds. Select all true statements.",
    "Velocity vanishes at t = 2|Acceleration vanishes at t = 2|Displacement over the interval is zero|Distance travelled is 4 m",
    "AC",
    "Velocity is 3t(t − 2). The particle reaches −4 m at t = 2 and returns to zero, travelling 8 m.",
  ),
  response(
    "Numerical",
    "Circuits",
    "Twelve identical 6 ohm resistors form the edges of a cube. Find the equivalent resistance in ohms across opposite vertices.",
    "5",
    "Symmetry gives three parallel edges, then six, then three in series as groups. Add 2 + 1 + 2.",
  ),
  choice(
    "Equilibrium",
    "For an exothermic gas reaction A + B ⇌ C at equilibrium, which independent changes favour C in an ideal system?",
    "Decrease temperature|Compress at constant temperature|Add a catalyst|Add inert gas at constant volume and temperature",
    "AB",
    "Lower temperature favours heat release. Compression favours fewer gas molecules. A catalyst changes rates, not equilibrium.",
  ),
  response(
    "Numerical",
    "Kinetics",
    "A first-order decay leaves one eighth of the initial sample after 42 minutes. Enter its half-life in minutes.",
    "14",
    "One eighth represents three half-lives.",
  ),
  choice(
    "Algebra",
    "A real 2 × 2 matrix has trace 5 and determinant 6. Which statements must hold?",
    "It is symmetric|It is invertible|Its eigenvalues are 2 and 3|It is diagonalizable over the reals",
    "BCD",
    "The characteristic polynomial factors as (x − 2)(x − 3). Distinct real eigenvalues give independent eigenvectors. Symmetry is unnecessary.",
  ),
  response(
    "Numerical",
    "Calculus",
    "Find three times the area enclosed between y = x² and y = 4x − x².",
    "8",
    "Integrate 4x − 2x² from 0 to 2 and multiply by three.",
  ),
];
const reading = choice(
  "Reading",
  "A trial reduced travel time but increased fares. The report recommends studying discounts before expansion. Which inference is supported?",
  "All fares will fall|Expansion is complete|Affordability remains a concern|Travel time rose",
  "C",
  "The recommendation addresses the higher fares.",
);
const probability = choice(
  "Probability",
  "A bag holds 3 red and 2 blue counters. Two are drawn without replacement. What is the probability both are red?",
  "3/10|9/25|1/5|3/5",
  "A",
  "Multiply 3/5 by 2/4.",
);
const linear = response(
  "Numerical",
  "Linear models",
  "A ride costs 15 plus 3 per kilometre. How many kilometres does a fare of 51 buy?",
  "12",
  "Subtract 15 and divide by 3.",
);
const sat = [
  reading,
  english,
  choice(
    "Transitions",
    "The sample was small. ___, a second study was commissioned. Choose the logical transition.",
    "Similarly|Consequently|Instead|Nevertheless",
    "B",
    "The second study follows from the limitation.",
  ),
  linear,
  algebra,
  probability,
];
const cs = [
  choice(
    "Algorithms",
    "Which strategy finds shortest paths by edge count in an unweighted graph?",
    "Depth-first search|Breadth-first search|Heap sort|Binary search",
    "B",
    "BFS visits successive distance layers.",
  ),
  choice(
    "Databases",
    "Which operation keeps only rows present in both sets?",
    "UNION|EXCEPT|INTERSECT|CROSS JOIN",
    "C",
    "Intersection returns common tuples.",
  ),
  choice(
    "Operating systems",
    "Which are necessary conditions for deadlock in the classic resource model?",
    "Mutual exclusion|Hold and wait|Preemption required|Circular wait",
    "ABD",
    "The other condition is no preemption.",
  ),
  response(
    "Numerical",
    "Memory",
    "A byte-addressed system uses 4 KiB pages. How many bits encode the page offset?",
    "12",
    "4096 is 2 to the power 12.",
  ),
  choice(
    "Networks",
    "Which protocol provides reliable ordered byte streams?",
    "UDP|ARP|ICMP|TCP",
    "D",
    "TCP sequences and acknowledges bytes.",
  ),
  probability,
];
const polity = choice(
  "Indian polity",
  "Which body amends the Constitution of India under Article 368, with state ratification when required?",
  "Parliament|Finance Commission|Election Commission|Union Public Service Commission",
  "A",
  "Article 368 sets out the parliamentary amendment procedure.",
);
const civil = [
  polity,
  choice(
    "Geography",
    "Which process explains most rainfall on the windward slope of a mountain?",
    "Descending air warms|Moist air rises and cools|Ocean depth increases|Dry air contracts at sea level",
    "B",
    "Uplift cools moist air, allowing condensation.",
  ),
  banking,
  logic,
  reading,
  response(
    "Descriptive",
    "Governance",
    "A city wants to cut bus delays without reducing access in low-income areas. Propose two measures and one indicator for each.",
    "Discuss alternatives such as bus lanes and minimum service levels. Track travel time and route coverage.",
    "Explain an implementation constraint and how you would measure distributional effects.",
  ),
];
const law = [
  reading,
  logic,
  data,
  choice(
    "Legal reasoning",
    "Assume a rule requires written notice at least 10 days before a hearing. A party received written notice 8 days before. Which conclusion follows from this rule alone?",
    "The notice was timely|The hearing must be cancelled|The notice period was too short|Oral consent was given",
    "C",
    "Eight is less than ten. No remedy is specified.",
  ),
  english,
  probability,
];

const fractions = choice(
  "Fractions",
  "A box contains 36 cards. A third are red and a quarter are blue. The rest are green. How many are green?",
  "9|12|15|21",
  "C",
  "Subtract 12 red and 9 blue from 36.",
);
const series = choice(
  "Patterns",
  "The first term is 4. Each new term is double the last term minus one. What is the fourth term?",
  "13|21|25|32",
  "C",
  "Apply the rule three times to obtain 7, 13 and 25.",
);
const ratio = choice(
  "Ratios",
  "A and B split 840 in the ratio 3 to 4. How much more does B receive?",
  "60|90|120|210",
  "C",
  "There are seven equal parts. The difference is one part.",
);
const aptitude = [data, logic, english, reading, ratio, series];
const research = [
  choice(
    "Sampling",
    "A student estimates travel time for the entire university by surveying only residents of one hostel. What is the main concern?",
    "Small measurement units|Coverage bias|Too many variables|Random assignment",
    "B",
    "Commuters have no opportunity to enter the sample.",
  ),
  choice(
    "Study design",
    "Which procedure best balances confounding variables in expectation between two intervention groups?",
    "Double follow-up time|Choose volunteers for treatment|Assign participants at random|Measure only one outcome",
    "C",
    "Random allocation makes assignment independent of baseline characteristics in expectation.",
  ),
  data,
  response(
    "Short",
    "Methods",
    "Two teams use different definitions of attendance. What must they agree on before pooling their data?",
    "Specify the unit, time window and inclusion rule. Check whether both sets can be recoded consistently.",
  ),
  response(
    "Short",
    "Interpretation",
    "Library visitors score higher on average. Give one plausible explanation besides the effect of visits.",
    "Students with more study time might both visit more and score higher. State how you could measure the alternative.",
  ),
  response(
    "Descriptive",
    "Proposal",
    "Design a small study to test whether spaced revision improves delayed recall. Include a comparison group and one ethical safeguard.",
    "Define the population and allocation, hold total study time constant, predefine the delay and outcome and explain consent.",
  ),
];
const language = [
  reading,
  english,
  sat[2],
  comprehension,
  response(
    "Short",
    "Speaking",
    "Prepare a one-minute response describing a change to your daily routine. Explain what prompted it and give a specific outcome.",
    "Check that your sequence is clear and that you support your claim with a detail. Practise aloud before summarising.",
  ),
  response(
    "Descriptive",
    "Writing",
    "Some schools reserve one day a week for projects. Others prefer daily subject lessons. Compare both approaches and defend your preference.",
    "Develop each view with an example, explain a trade-off and connect your conclusion to your argument.",
  ),
];
const school = [
  fractions,
  series,
  plant,
  reading,
  response(
    "Short",
    "Science",
    "Two identical wet towels dry in different times. One is spread out while the other is folded. Explain the difference under otherwise identical conditions.",
    "Spreading exposes more wet surface to air, allowing faster evaporation.",
  ),
  response(
    "Descriptive",
    "Writing",
    "Write a paragraph proposing one way to reduce food waste in your school. Include an observation and a way to measure improvement.",
    "Identify a source of waste, propose an achievable change and compare leftover amounts before and after.",
  ),
];
const teaching = [
  choice(
    "Assessment",
    "Which action uses assessment to guide the very next lesson?",
    "File final grades|Rank the class|Group errors from exit slips for reteaching|Publish attendance",
    "C",
    "Exit slips reveal misunderstandings while the teaching sequence can still change.",
  ),
  choice(
    "Pedagogy",
    "A learner insists 1/8 is larger than 1/4 because 8 is larger. Which first activity most directly tests this idea?",
    "Recite the times table|Compare equal-sized paper strips folded into eighths and quarters|Convert to percentages by rote|Skip to addition",
    "B",
    "Using equal wholes isolates how increasing the number of equal parts changes one part.",
  ),
  reading,
  english,
  fractions,
  plant,
];
const management = [
  reading,
  logic,
  data,
  probability,
  linear,
  response(
    "Numerical",
    "Work rates",
    "Machine A completes a batch in 10 hours and B in 15. At constant rates, how many hours will they need together for one batch?",
    "6",
    "Their hourly rates sum to one sixth of a batch.",
  ),
];
const gaokao = [
  algebra,
  probability,
  english,
  reading,
  response(
    "Numerical",
    "Sequences",
    "An arithmetic sequence starts at 3 and increases by 4 per term. Find the sum of its first 20 terms.",
    "820",
    "The twentieth term is 79. Multiply the average of 3 and 79 by 20.",
  ),
  response(
    "Descriptive",
    "Composition",
    "A student says that speed matters most in learning. Another says that pausing to question assumptions is more valuable. Write an argument in Chinese drawing on both views.",
    "Develop a clear position, use specific evidence and consider the limits of the opposing argument.",
  ),
];

const applied = [
  response(
    "Numerical",
    "Rates",
    "A workshop makes 180 units in 3 hours. At the same rate, how many minutes will it take to make 75 units?",
    "75",
    "The workshop makes one unit each minute.",
  ),
  choice(
    "Measurement",
    "Two groups measured the same length. Group A recorded 20, 21 and 22 cm. Group B recorded 19, 21 and 23 cm. What is true?",
    "A has the higher mean|B has the higher mean|Both means and ranges are equal|The means are equal and A has the smaller range",
    "D",
    "Both means are 21 cm. The ranges are 2 and 4 cm.",
  ),
  response(
    "Short",
    "Working with evidence",
    "Every class that used new textbooks also received extra teaching time. Explain why a rise in scores cannot be attributed to the textbooks alone.",
    "The extra teaching time varied with textbook use. Compare classes with the same teaching time and different materials.",
  ),
  response(
    "Descriptive",
    "Practical work",
    "Design an investigation into how sheet size affects the time a paper parachute takes to fall. State what you would vary, measure and keep constant.",
    "Vary sheet area, use a fixed drop height and load and record fall time. Repeat trials and compare average times and spread.",
  ),
];
const senior = [reading, english, ...applied];
const technical = [
  choice(
    "Dimensional reasoning",
    "A sensor samples at 250 readings per second. Each reading uses 16 bits. Ignoring overhead, how many bytes are stored in 8 seconds?",
    "500|2000|4000|32000",
    "C",
    "Multiply 250 by 8 seconds and 2 bytes per reading.",
  ),
  response(
    "Numerical",
    "Efficiency",
    "A device with constant input power of 2.5 kW delivers 1.9 kW of useful output. Enter the efficiency as a percentage.",
    "76",
    "Divide useful output by input and multiply by 100.",
  ),
  response(
    "Numerical",
    "Reliability",
    "Two independent components work with probabilities 0.9 and 0.8. The system needs at least one working component. Enter the probability that it works.",
    "0.98",
    "Both fail with probability 0.1 times 0.2. Subtract this from 1.",
  ),
  applied[1],
  response(
    "Short",
    "Fault analysis",
    "A reading jumps after both the sensor and its software are replaced. How would you distinguish a calibration problem from a conversion error?",
    "Test a known reference input. Compare raw readings with the expected signal, then check the software conversion separately.",
  ),
  response(
    "Descriptive",
    "Project discussion",
    "Choose a technical project. Explain how you would halve running cost without changing its performance target. Give a calculation and a way to verify it.",
    "State the cost baseline, define the performance metric and compare alternatives. Validate the saving under the same operating conditions.",
  ),
];
const judiciary = [
  polity,
  law[3],
  choice(
    "Evidence",
    "Assume only signed receipts prove payment under a fictional rule. The record has an unsigned receipt and a witness statement. What follows under this rule?",
    "Payment is proved|Payment is not proved by the record|Payment never occurred|The witness was dishonest",
    "B",
    "The record lacks the required proof. That alone cannot establish what actually happened.",
  ),
  response(
    "Short",
    "Interpretation",
    "A fictional bylaw bans vehicles in a park and exempts ambulances responding to emergencies. Does an ambulance making a scheduled delivery qualify under the stated exception? Explain.",
    "No. Identify the emergency condition and explain why a scheduled delivery alone does not meet it.",
  ),
  response(
    "Short",
    "Translation",
    "Translate this sentence into your examination language, preserving the distinction between obligation and permission. The clerk must record the objection and may request clarification.",
    "Use mandatory language for recording and discretionary language for requesting clarification. Check that the actor is unchanged.",
  ),
  response(
    "Descriptive",
    "Judgment writing",
    "Under a fictional contract, a refund is due if goods arrive after 1 June unless the buyer agreed in writing to an extension. Delivery was on 3 June. The seller proves only a verbal extension. Write a reasoned decision.",
    "Set out the issue, distinguish the agreed deadline from the exception, apply the writing requirement and explain why a refund follows.",
  ),
];
const commerce = [
  choice(
    "Accounts",
    "A business buys equipment for 6000 in cash. Ignoring tax and depreciation, how does the transaction affect total assets immediately?",
    "Rise by 6000|Fall by 6000|No change|Rise by 12000",
    "C",
    "Equipment increases by the same amount that cash decreases.",
  ),
  response(
    "Numerical",
    "Break-even",
    "A stall pays 1200 in fixed costs and 30 per unit sold. Each unit sells for 50. How many units cover all costs?",
    "60",
    "Contribution per unit is 20. Divide 1200 by 20.",
  ),
  data,
  english,
  response(
    "Short",
    "Economics",
    "A student spends the only free hour revising instead of tutoring for a fee of 200. If tutoring is the next best alternative, explain the opportunity cost.",
    "The student gives up the tutoring opportunity worth 200. It is the value forgone, even though no payment was made.",
  ),
  response(
    "Descriptive",
    "Enterprise",
    "A small business reports rising sales but has less cash available to pay suppliers. Explain two possible causes and suggest a way to test each.",
    "Consider credit sales and unsold stock. Compare receivable collection times and inventory levels with prior periods.",
  ),
];
const olympiad = [
  choice(
    "Divisibility",
    "Which number leaves remainder 2 when divided by 5 and remainder 1 when divided by 3?",
    "12|17|22|27",
    "C",
    "All four leave 2 on division by 5. Only 22 leaves 1 on division by 3.",
  ),
  response(
    "Numerical",
    "Counting",
    "Five friends each shake hands with every other friend exactly once. How many handshakes occur?",
    "10",
    "There are 5 times 4 ordered choices but each pair is counted twice.",
  ),
  algebra,
  probability,
  response(
    "Short",
    "Geometry",
    "A rectangle has perimeter 24 and whole-number sides. What is the largest possible area? Explain.",
    "The sides sum to 12. Their product is 36 minus the square of the difference of one side from 6, so the maximum is 36.",
  ),
  response(
    "Descriptive",
    "Proof",
    "Prove that the product of three consecutive positive integers is divisible by 6.",
    "At least one factor is even and exactly one is divisible by 3. Since 2 and 3 are coprime, the product is divisible by 6.",
  ),
];

function outline(e: Exam): Question[] {
  const names = e.topics.length ? e.topics : ["your first syllabus unit"];
  const prompts = [
    ["Define the central idea in", "Give a precise definition and one example that fits it."],
    [
      "Explain a common misunderstanding about",
      "State the misconception, correct it and explain why it fails.",
    ],
    ["Construct a worked example for", "Identify the inputs, show each step and check the result."],
    ["Describe a situation where you would apply", "Connect the facts of your scenario to a relevant rule."],
    [
      "Compare two approaches to studying a problem in",
      "Use the same example for both approaches and discuss a trade-off.",
    ],
    [
      "Write a short teaching note on",
      "Include a definition, one application and an exception or limitation.",
    ],
  ];
  return prompts.map(([verb, key], i) => {
    const topic = names[i % names.length].slice(0, 120);
    return response(
      i < 3 ? "Short" : "Descriptive",
      topic,
      verb + " " + topic + ".",
      key,
      "Check terminology and details against your syllabus or notes.",
    );
  });
}
const named = new Map<string, Question[]>([
  ["JEE Main", main],
  ["JEE Advanced", advanced],
  ["NEET UG", [optics, chemical, genes, cells, plant, ecology]],
  [
    "SBI PO",
    [
      ...bank.slice(0, 4),
      response(
        "Descriptive",
        "Email",
        "Draft an email explaining a temporary branch closure, the reopening date and two alternative services.",
        "Include a clear subject, date, service alternatives and a contact route.",
      ),
      response(
        "Descriptive",
        "Report",
        "Write a report on reducing waiting time at a busy branch. Use the request volumes in question one.",
        "Distinguish the measured change in volume from your proposed response. Include a pilot and a metric.",
      ),
    ],
  ],
  ["IBPS PO", bank],
  [
    "RBI Grade B",
    [
      data,
      logic,
      banking,
      english,
      response(
        "Short",
        "Economics",
        "An index rose from 120 to 126. Explain why the inflation rate over this interval differs from the index point change.",
        "The change is six points relative to 120, or five percent. Rates depend on the base.",
      ),
      response(
        "Descriptive",
        "Management",
        "A branch rewards staff only for the number of accounts opened. Discuss possible unintended incentives and design a more balanced performance measure.",
        "Consider customer needs, quality, incentives and follow-up. Explain how to check for gaming of the new measure.",
      ),
    ],
  ],
  ["SSC CGL", aptitude],
  ["CUET UG", [reading, english, logic, ratio, series, data]],
  ["IBPS Clerk CSA", [banking, logic, ratio, data, english, reading]],
  ["CAT", management],
  ["CTET Paper I", teaching],
  ["Gaokao", gaokao],
  ["SAT", sat],
  ["GATE CS", cs],
  ["UPSC Civil Services", civil],
  ["CLAT UG", law],
]);

const drills: [RegExp, Question[]][] = [
  [/Civil law.*Criminal law/i, judiciary],
  [/^Language Core paper/i, senior],
  [/^Core paper Applied questions/i, [logic, ratio, ...applied]],
  [/Selected GATE paper|Engineering theory|Trade concepts|Operational scenarios/i, technical],
  [/Accountancy Business studies/i, commerce],
  [/Number theory Geometry/i, olympiad],
];

function skillsFor(e: Exam, subject: string) {
  const match = drills.find(([pattern]) => pattern.test(subject));
  if (match) return match[1];
  if (e.stage === "PhD & research" || /research methods/i.test(subject)) return research;
  if (e.field === "Teaching") return teaching;
  if (e.field === "Management") return management;
  if (/listening|speaking/i.test(subject)) return language;
  if (e.stage === "School" && /Class [6-9]\b/i.test(e.name)) return school;
}

function subjectPool(e: Exam, subject: string) {
  if (/physics/i.test(subject) && /chemistry/i.test(subject))
    return /biology/i.test(subject)
      ? [genes, chemical, physics, plant]
      : [physics, mole, algebra, probability];
  if (e.field === "Law") return law;
  if (/computer science|database|data structures/i.test(subject)) return cs;
  if (/Indian polity/i.test(subject)) return civil;
  if (/aptitude|quantitative|reasoning/i.test(subject)) return [logic, data, reading, probability];
  if (/mathematics|maths/i.test(subject)) return [linear, probability, algebra, data];
}

export function sample(e: Exam): Paper {
  if (!e.personal) {
    const questions = named.get(e.name);
    if (questions) return { label: "Original mini paper · " + e.name, questions };
    if (e.field === "Banking & finance") return { label: "Banking skills · mixed practice", questions: bank };
    const subject = e.topics.join(" ");
    const skills = skillsFor(e, subject);
    if (skills) return { label: "Shared subject drills · mixed practice", questions: skills };
    const pool = subjectPool(e, subject);
    if (pool)
      return {
        label: "Shared subject drills · topic review",
        questions: [...pool.slice(0, 4), ...outline(e).slice(4)],
      };
  }
  return { label: "Syllabus review · written prompts", questions: outline(e) };
}
