import type { Kit } from "./exercises";
import type { Question } from "./papers";

// All legal rules in these exercises are fictional and supplied in the question.
export function legal(k: Kit): Question[] {
  const { e, seed, a, b, c, x, mc, calc, written, logic, evidence, english } = k;
  const judge = e.field === "Judiciary" || /Judicial|Court law clerk/i.test(e.name);
  const subject = /Patent/.test(e.name)
    ? "patent renewal"
    : /CS |CSEET/.test(e.name)
      ? "company filing"
      : /Insolvency/.test(e.name)
        ? "creditor claim"
        : /Officer|Bank/.test(e.name)
          ? "loan dispute"
          : "appeal";
  const late = seed % 3,
    day = b + a + late;
  const limit = mc(
    "Time limits",
    `Under a fictional ${subject} rule the period is ${a} days, excluding the day of notice. Notice is given on day ${b} and filing occurs on day ${day}. Is it timely?`,
    late ? `No, late by ${late} day(s)` : "Yes, on the last day",
    ["Yes, with one full day left", `No, late by ${late + 1} day(s)`, "Cannot tell without a month name"],
    `Day ${b + 1} counts as the first day. The final day is ${b} + ${a} = ${a + b}. Compare day ${day} with that boundary. Including notice day shifts the deadline one day too early.`,
  );
  const loss = 500 + (seed % 9800);
  const remedy = calc(
    "Remedies",
    `In a fictional damages code, recovery equals proven loss less avoided costs, capped at ${loss + c}. Loss was ${loss + a} and ${a + late} was saved. Find recovery.`,
    loss - late,
    `Subtract avoided expenditure first to obtain ${loss - late}. This amount is below the cap of ${loss + c}. A ceiling cannot raise the recovery to the maximum.`,
  );
  const rule = mc(
    "Necessary conditions",
    `A fictional ${subject} scheme requires a signed statement and a receipt unless a waiver replaces the receipt. P has a waiver but no signature. Decide.`,
    "The signature is still missing",
    ["The waiver covers all conditions", "The receipt is always mandatory", "Neither document is required"],
    "The waiver changes one branch of the test. Write the rule as signature AND (receipt OR waiver). The second part succeeds but the first fails, so P cannot qualify.",
  );
  const proof = mc(
    "Evidence",
    `A witness read a summary of ${b} transactions without seeing originals. Which step best tests accuracy?`,
    "Reconcile each line with the original record",
    ["Count the pages", "Ask how long the summary took", "Use another copy of the same summary"],
    "Compare the summary with the underlying transactions. A duplicate can reproduce the same omission. Time spent compiling it gives no independent check.",
  );
  const precedent = written(
    "Distinguishing cases",
    `A fictional precedent excuses a ${c}-day delay only when a documented outage prevented filing. A later applicant simply forgot. Distinguish the cases.`,
    "The causal condition for excusing the delay is absent.",
    "Identify the narrow basis of the earlier decision. Even an identical duration cannot establish that a portal failure prevented filing. Without that fact, the earlier exception supplies no relief.",
  );
  const order = written(
    "Judgment writing",
    `Under a fictional rule, award only evidenced unpaid fees. A claims ${loss + x}. Signed records prove ${loss} and an admitted payment is ${b}. Write a reasoned order.`,
    `Award ${loss - b}. Reject the unsupported balance and credit the payment.`,
    `First identify the unpaid amount as the issue. The signed records support ${loss}, leaving ${x} unproved. Deduct ${b} only from the evidenced amount. State the net award of ${loss - b} expressly.`,
    true,
  );
  if (judge) return [limit, rule, remedy, proof, precedent, order];
  if (/LSAT|LNAT/.test(e.name))
    return [rule, proof, logic, evidence, english, /LNAT/.test(e.name) ? precedent : limit];
  if (/PG|LLM|Professional|Officer|Prosecutor|Patent|Executive|Insolvency|Bar Examination/.test(e.name))
    return [rule, limit, proof, remedy, precedent, logic];
  return [rule, proof, limit, logic, remedy, evidence];
}

export function publicService(k: Kit): Question[] {
  const {
    e,
    seed,
    a,
    b,
    c,
    n,
    x,
    calc,
    mc,
    written,
    logic,
    english,
    sequence,
    ratio,
    average,
    evidence,
    scale,
  } = k;
  const place = e.region ?? "a district";
  const target = 120 + (seed % 4081);
  const budget = calc(
    "Public expenditure",
    `A pilot in ${place} sets aside ${100 * target} units. Administration uses ${a}% and training uses ${c}% of the original budget. Find the balance.`,
    (100 - a - c) * target,
    `Both shares have the same base, so add them before subtracting. ${100 - a - c}% remains. Multiply that percentage by ${100 * target} to get ${(100 - a - c) * target} units.`,
  );
  const climate = mc(
    "Physical geography",
    `A moist air mass rises ${b * 100} m up a ridge and cools to saturation. Why is rain likely on the windward slope?`,
    "Expansion cools rising air and favours condensation",
    ["Pressure rises with altitude", "Leeward descent always cools air", "Height prevents condensation"],
    "Pressure drops as air rises. The expanding parcel cools. Once saturated, further cooling can produce droplets. Air descending the far side generally warms instead.",
  );
  const density = calc(
    "Demography",
    `A district of ${target} km² has ${target * b} residents. A neighbouring ${target} km² has ${target * (b + 2 * c)}. Find combined population per km².`,
    b + c,
    `Add both populations to obtain ${2 * target * (b + c)}. Divide by total area ${2 * target} km². The simple average of densities works here only because areas match.`,
  );
  const council = mc(
    "Decision rules",
    `A council has ${3 * b} seats. A fictional rule needs two thirds of all seats to pass. Exactly ${a} members abstain. How many yes votes are required?`,
    String(2 * b),
    [String(2 * b - 1), String(2 * b + 1), String(3 * b - a)],
    `The denominator is all ${3 * b} seats, regardless of attendance. Divide by three and multiply by two for ${2 * b}. Abstentions reduce possible yes votes but the threshold is fixed.`,
  );
  const policy = written(
    "Policy analysis",
    `A pilot in ${place} gives ${n} households devices. Only ${b} use them weekly. Recommend a test before expansion.`,
    `Interview users and non-users, test support in comparable areas and measure weekly use.`,
    `Observed uptake is ${b}/${n}. That does not distinguish training gaps from poor connectivity. Compare supported and similar unsupported groups over the same time. Track access by subgroup and cost per active household before scaling.`,
    true,
  );
  const motion = calc(
    "Navigation",
    `A patrol travels ${3 * a} km east and ${4 * a} km north. Find the direct distance back to base.`,
    5 * a,
    `The legs are perpendicular. Square them and add to get ${25 * a * a}. The positive square root is ${5 * a} kilometres. Adding the legs gives total travel instead.`,
    "km",
  );
  const schedule = calc(
    "Timetabling",
    `A transport service runs every ${a} minutes starting at minute zero. How many departures occur through minute ${x}, including both endpoints?`,
    b + 1,
    `There are ${x}/${a} = ${b} complete intervals. Count the first departure at zero as well, giving ${b + 1}. Excluding the end would remove one departure.`,
  );
  if (/Forest/.test(e.name)) return [climate, k.ecology, density, evidence, budget, policy];
  if (/EPSO reasoning/.test(e.name)) return [evidence, logic, sequence, k.rate, average, budget];
  if (e.field === "Civil services" || /Public service|CAPF/.test(e.name))
    return [
      council,
      climate,
      budget,
      evidence,
      seed % 2 ? density : scale,
      /Group IV/.test(e.name) ? logic : policy,
    ];
  if (e.field === "Defence" || /Police|Academy|SSC GD|CPO/i.test(e.name))
    return [
      motion,
      scale,
      english,
      logic,
      /NDA|Navy/.test(e.name) ? k.quad : climate,
      /NDA|Navy/.test(e.name) ? k.energy : budget,
    ];
  if (/Railway|RRB|ALP/.test(e.name)) return [schedule, motion, k.energy, sequence, average, logic];
  return [
    budget,
    /Stenographer|Assistant/.test(e.name) ? evidence : sequence,
    english,
    logic,
    seed % 2 ? ratio : average,
    /SSC/.test(e.name) ? climate : schedule,
  ];
}

export function pedagogy(k: Kit): Question[] {
  const { a, b, c, seed, x, mc, written, calc, english, ratio } = k;
  const total = 20 + (seed % 21);
  const feedback = mc(
    "Formative assessment",
    `After a lesson ${a} of ${total} pupils add denominators when adding fractions. What best informs the next lesson?`,
    "Ask pupils to model the sum using equal strips",
    ["Lower marks without comment", "Repeat the answer aloud", "Change to a faster timed test"],
    "The error concerns the size of the unit. Drawing equal strips makes that reasoning visible. Feedback can then target the misconception and a fresh item can test transfer.",
  );
  const access = mc(
    "Inclusive teaching",
    `A class must compare ${c} recorded speeches for argument quality. Which accommodation supports a pupil with hearing loss while preserving this goal?`,
    "Provide accurate transcripts",
    ["Remove the reasoning task", "Grade only spelling", "Supply the winning argument"],
    "A transcript changes the sensory route while preserving the need to compare claims. Supplying the conclusion would remove the assessed skill.",
  );
  const change = calc(
    "Learning data",
    `A group of ${b * 2} has a mean score of ${a}. After feedback the total increases by ${2 * b * c}, with no change in group size. Find the new mean.`,
    a + c,
    `The original total is ${2 * x}. Divide the gain by ${2 * b} to get a mean gain of ${c}. Add that to ${a}, giving ${a + c}. Individual gains cannot be inferred.`,
  );
  const scaffold = mc(
    "Scaffolding",
    `A learner can solve a ${b}-word problem with a diagram prompt. What is the best next step toward independence?`,
    "Fade the prompt across comparable tasks",
    ["Always draw the diagram for them", "Stop all practice", "Assess handwriting instead"],
    "Temporary support should be adjusted to performance. Gradually removing the cue tests whether the learner can select the strategy without the teacher doing the cognitive work.",
  );
  const plan = written(
    "Lesson design",
    `Design a short exit ticket for the claim that ${a}/${a + b} exceeds ${a}/${a + b + c}.`,
    "Ask for a diagram using two equal wholes and a one-sentence explanation.",
    "Both fractions take the same number of parts. Increasing the denominator shrinks each part. Check that pupils keep the whole constant and can explain the comparison on a new pair.",
  );
  return [feedback, access, change, scaffold, english, /teacher recruitment/i.test(k.e.name) ? plan : ratio];
}
