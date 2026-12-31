import { compose } from "./compose";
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
  "Acceleration is 3 m/s². Use half the acceleration times time squared. Newton's second law gives 6/2. Starting at rest, the distance is 0.5 × 3 × 16 = 24 m.",
);
const mole = choice(
  "Stoichiometry",
  "What amount of oxygen gas reacts completely with 6 mol of hydrogen gas to form water?",
  "1.5 mol|2 mol|3 mol|6 mol",
  "C",
  "The balanced equation uses two molecules of hydrogen per molecule of oxygen. In 2H₂ + O₂ → 2H₂O the coefficients are mole ratios too. Divide six by two to obtain three mol of O₂.",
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
  "For the same electron count, the greater nuclear charge pulls the electrons closer. Compare proton counts along this isoelectronic series. The highest proton count gives the strongest attraction.",
);
const algebra = choice(
  "Algebra",
  "The roots of x² − 7x + 8 = 0 are a and b. Find a² + b².",
  "17|25|33|49",
  "C",
  "Use (a + b)² − 2ab = 49 − 16. Comparing coefficients gives a + b = 7 and ab = 8. The subtraction removes the cross term, leaving 33.",
);
const genes = choice(
  "Genetics",
  "One parent is Aa and the other aa at a single locus. What fraction of offspring is expected to be heterozygous?",
  "0|1/4|1/2|3/4",
  "C",
  "The first parent transmits A half the time. The second always transmits a. Only the combination A with a gives a heterozygote. The other half are aa.",
);
const cells = choice(
  "Cell biology",
  "Which structure directly synthesises a polypeptide by reading mRNA?",
  "Golgi apparatus|Ribosome|Lysosome|Centriole",
  "B",
  "Ribosomes translate the sequence of codons into a chain of amino acids. The template is mRNA and transfer RNAs bring amino acids. The ribosome positions both and catalyses peptide-bond formation.",
);
const plant = choice(
  "Plant physiology",
  "Which tissue carries most water from roots to leaves in a flowering plant?",
  "Xylem|Phloem|Epidermis|Cork",
  "A",
  "Water moves through the conducting cells of xylem along a water potential gradient. Transpiration drives the upward stream through vessels and tracheids. Phloem primarily transports sugars.",
);
const ecology = choice(
  "Ecology",
  "A population doubles every three years under constant conditions. Starting from 50, how many individuals are expected after nine years?",
  "150|200|300|400",
  "D",
  "Three doublings multiply the population by eight. Nine years contains three complete intervals of three years. The counts progress from 50 to 100, 200 and finally 400.",
);
const data = choice(
  "Data interpretation",
  "A branch processed 320 requests in June and 400 in July. What was the percentage increase?",
  "20%|25%|40%|80%",
  "B",
  "The increase is 80. Divide by the initial 320, then multiply by 100. This gives 25%. Using July instead would calculate the decline needed to return to June's volume.",
);
const logic = choice(
  "Reasoning",
  "All verified files are stamped. No stamped file is pending. Which conclusion must follow?",
  "All stamped files are verified|All pending files are verified|No verified file is pending|Some verified files are pending",
  "C",
  "A verified file must be stamped and therefore cannot be pending. This is a one-way implication. The existence of a stamp alone does not prove verification.",
);
const english = choice(
  "English",
  "Choose the verb that completes the sentence. Each of the reports ___ a date.",
  "have|are having|were having|has",
  "D",
  "The subject is the singular pronoun 'each'. The phrase 'of the reports' identifies the group. Remove it and the singular verb becomes clear.",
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
  "Check organisation, evidence, grammar and whether your conclusion follows from the argument. For example, pair low-bandwidth banking with assisted counters. Compare service cost against reach and propose tracking failed transactions alongside successful first visits.",
);
const comprehension = response(
  "Short",
  "Comprehension",
  "A branch added assisted kiosks. Average wait time fell, but complaints rose among first-time users. In two sentences, explain why the figures can coexist.",
  "Averages can improve while a smaller group struggles. New users may need staff guidance even if routine transactions are faster.",
  "Separate the observed trend from a possible explanation. Returning customers may finish faster while newcomers need guided setup. Compare wait times and complaint rates separately for those groups to test this explanation.",
);
const bank = [data, logic, english, banking, comprehension, essay];
const main = [
  physics,
  response(
    "Numerical",
    "Electricity",
    "A 6 ohm and a 3 ohm resistor are connected in parallel across 12 V. Enter the total current in amperes.",
    "6",
    "Add the branch currents of 2 A and 4 A. Both branches have 12 V across them. Divide 12 by each resistance to get the currents, then sum for 6 A.",
  ),
  mole,
  chemical,
  algebra,
  response(
    "Numerical",
    "Calculus",
    "For f(x) = x³ − 3x, enter the slope of the tangent at x = 2.",
    "9",
    "Evaluate 3x² − 3 at x = 2. The derivative of the cubic is 3x², and the linear term contributes −3. The slope is 12 − 3 = 9.",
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
    "One eighth represents three half-lives. The remaining fractions are one half, one quarter and one eighth. Divide 42 minutes into three equal intervals of 14 minutes.",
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
    "Integrate 4x − 2x² from 0 to 2 and multiply by three. Equating the curves gives those endpoints. The antiderivative 2x² − 2x³/3 yields 8/3 square units, so the requested value is 8.",
  ),
];
const reading = choice(
  "Reading",
  "A trial reduced travel time but increased fares. The report recommends studying discounts before expansion. Which inference is supported?",
  "All fares will fall|Expansion is complete|Affordability remains a concern|Travel time rose",
  "C",
  "The recommendation addresses the higher fares. A discount proposal signals an unresolved cost concern. It neither guarantees action nor implies that expansion has occurred.",
);
const probability = choice(
  "Probability",
  "A bag holds 3 red and 2 blue counters. Two are drawn without replacement. What is the probability both are red?",
  "3/10|9/25|1/5|3/5",
  "A",
  "Multiply 3/5 by 2/4. After the first red, two red counters remain among four. The product is 6/20 or 3/10. Keeping five in the denominator would assume replacement.",
);
const linear = response(
  "Numerical",
  "Linear models",
  "A ride costs 15 plus 3 per kilometre. How many kilometres does a fare of 51 buy?",
  "12",
  "Subtract 15 and divide by 3. The fixed charge leaves 36 to cover distance. At three per kilometre this buys 12 km. Check that 15 + 36 = 51.",
);
const sat = [
  reading,
  english,
  choice(
    "Transitions",
    "The sample was small. ___, a second study was commissioned. Choose the logical transition.",
    "Similarly|Consequently|Instead|Nevertheless",
    "B",
    "The second study follows from the limitation. A small sample is the reason for additional research. Choose a result connector rather than a signal of contrast or illustration.",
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
    "BFS visits successive distance layers. It first enqueues immediate neighbours and processes them before more distant vertices. In an unweighted graph the first discovery therefore uses the fewest edges.",
  ),
  choice(
    "Databases",
    "Which operation keeps only rows present in both sets?",
    "UNION|EXCEPT|INTERSECT|CROSS JOIN",
    "C",
    "Intersection returns common tuples. Union would also retain rows present in only one set. Difference removes a shared row, the opposite of the requirement.",
  ),
  choice(
    "Operating systems",
    "Which are necessary conditions for deadlock in the classic resource model?",
    "Mutual exclusion|Hold and wait|Preemption required|Circular wait",
    "ABD",
    "The other condition is no preemption. A resource cannot be seized forcibly. Combined with exclusive use, holding resources while waiting and a circular dependency, this permits deadlock. Preemption would break that condition.",
  ),
  response(
    "Numerical",
    "Memory",
    "A byte-addressed system uses 4 KiB pages. How many bits encode the page offset?",
    "12",
    "4096 is 2 to the power 12. Each page holds 4 × 1024 bytes. Addressing positions zero through 4095 requires twelve binary digits, independent of the number of pages.",
  ),
  choice(
    "Networks",
    "Which protocol provides reliable ordered byte streams?",
    "UDP|ARP|ICMP|TCP",
    "D",
    "TCP sequences and acknowledges bytes. The receiver uses sequence numbers to reorder data. Missing data can be retransmitted. UDP offers no such delivery guarantee.",
  ),
  probability,
];
const polity = choice(
  "Indian polity",
  "Which body amends the Constitution of India under Article 368, with state ratification when required?",
  "Parliament|Finance Commission|Election Commission|Union Public Service Commission",
  "A",
  "Article 368 sets out the parliamentary amendment procedure. The two Houses must pass the bill. Where ratification is needed the states participate, but none of the listed commissions enacts amendments.",
);
const civil = [
  polity,
  choice(
    "Geography",
    "Which process explains most rainfall on the windward slope of a mountain?",
    "Descending air warms|Moist air rises and cools|Ocean depth increases|Dry air contracts at sea level",
    "B",
    "Uplift cools moist air, allowing condensation. Air expands at lower pressure. At saturation, droplets form and can fall on the windward side before the air descends.",
  ),
  banking,
  logic,
  reading,
  response(
    "Descriptive",
    "Governance",
    "A city wants to cut bus delays without reducing access in low-income areas. Propose two measures and one indicator for each.",
    "Discuss alternatives such as bus lanes and minimum service levels. Track travel time and route coverage.",
    "Explain an implementation constraint and how you would measure distributional effects. Pilot a peak-period lane and protect a minimum service frequency. Compare journey times by neighbourhood and track residents within walking distance of a stop.",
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
    "Eight is less than ten. No remedy is specified. The shortfall is two days. A finding that the condition failed does not determine the consequence without another rule.",
  ),
  english,
  probability,
];

const fractions = choice(
  "Fractions",
  "A box contains 36 cards. A third are red and a quarter are blue. The rest are green. How many are green?",
  "9|12|15|21",
  "C",
  "Subtract 12 red and 9 blue from 36. One third of the total gives 12 and one quarter gives 9. Their sum is 21, leaving 15 green cards.",
);
const series = choice(
  "Patterns",
  "The first term is 4. Each new term is double the last term minus one. What is the fourth term?",
  "13|21|25|32",
  "C",
  "Apply the rule three times to obtain 7, 13 and 25. Term two is 2 × 4 − 1. Continuing gives 2 × 7 − 1 and finally 2 × 13 − 1. Stop after three updates.",
);
const ratio = choice(
  "Ratios",
  "A and B split 840 in the ratio 3 to 4. How much more does B receive?",
  "60|90|120|210",
  "C",
  "There are seven equal parts. The difference is one part. Divide 840 by 7 to get 120 per part. The shares are 360 and 480, whose difference is 120.",
);
const aptitude = [data, logic, english, reading, ratio, series];
const teaching = [
  choice(
    "Assessment",
    "Which action uses assessment to guide the very next lesson?",
    "File final grades|Rank the class|Group errors from exit slips for reteaching|Publish attendance",
    "C",
    "Exit slips reveal misunderstandings while the teaching sequence can still change. Group pupils by the misconception revealed, demonstrate a counterexample and check understanding on a fresh item.",
  ),
  choice(
    "Pedagogy",
    "A learner insists 1/8 is larger than 1/4 because 8 is larger. Which first activity most directly tests this idea?",
    "Recite the times table|Compare equal-sized paper strips folded into eighths and quarters|Convert to percentages by rote|Skip to addition",
    "B",
    "Using equal wholes isolates how increasing the number of equal parts changes one part. Each eighth covers only half as much as a quarter. This shows why comparing the denominators as whole numbers reverses the result.",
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
    "Their hourly rates sum to one sixth of a batch. Add 1/10 and 1/15 using denominator 30. The result 5/30 is the fraction completed per hour. Invert it to obtain six hours.",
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
    "The twentieth term is 79. Multiply the average of 3 and 79 by 20. There are 19 gaps, so the last term is 3 + 19 × 4. The average is 41, giving a sum of 820.",
  ),
  response(
    "Descriptive",
    "Composition",
    "A student says that speed matters most in learning. Another says that pausing to question assumptions is more valuable. Write an argument in Chinese drawing on both views.",
    "Develop a clear position, use specific evidence and consider the limits of the opposing argument.",
    "Contrast timed arithmetic practice with checking assumptions in a proof. Explain why speed benefits familiar routines, then defend a rule for slowing down on unfamiliar tasks.",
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
        "Lead with the closure and reopening dates. Offer online banking and a nearby branch, identify any service limitations and finish with a contact for urgent needs.",
      ),
      response(
        "Descriptive",
        "Report",
        "Write a report on reducing waiting time at a busy branch. Use the request volumes in question one.",
        "Distinguish the measured change in volume from your proposed response. Include a pilot and a metric.",
        "Requests rose by one quarter. That alone cannot establish longer waits. Pilot a staffed help desk and compare the median wait during matching hours before and after the change.",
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
        "Subtract 120 from 126, then divide by 120. Multiplying 0.05 by 100 gives 5%. A six-point rise from 200 would instead produce 3%.",
      ),
      response(
        "Descriptive",
        "Management",
        "A branch rewards staff only for the number of accounts opened. Discuss possible unintended incentives and design a more balanced performance measure.",
        "Consider customer needs, quality, incentives and follow-up. Explain how to check for gaming of the new measure.",
        "Volume rewards may encourage duplicate or unsuitable accounts. Combine active use, complaint resolution and random file review. Compare exception rates before and after the change.",
      ),
    ],
  ],
  ["SSC CGL", aptitude],
  ["CUET UG", [reading, english, logic, ratio, series, probability]],
  ["IBPS Clerk CSA", [banking, logic, ratio, data, english, reading]],
  ["CAT", management],
  ["CTET Paper I", teaching],
  ["Gaokao", gaokao],
  ["SAT", sat],
  ["GATE CS", cs],
  ["UPSC Civil Services", civil],
  ["CLAT UG", law],
]);

export function sample(e: Exam): Paper {
  if (e.personal) return { label: "Syllabus review · written prompts", questions: outline(e) };
  const questions = named.get(e.name) ?? compose(e);
  return { label: (e.template ? "Regional practice · " : "Original mini paper · ") + e.name, questions };
}
