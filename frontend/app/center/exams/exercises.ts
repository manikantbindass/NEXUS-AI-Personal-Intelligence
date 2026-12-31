import type { Exam } from "./catalog";
import type { Question } from "./papers";

// Vary worked cases reproducibly. Scheduling stores a full snapshot, not the seed.
export function exercise(e: Exam) {
  let seed = 17;
  for (const ch of [e.country, e.region, e.name].join("|"))
    seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  const a = 3 + (seed % 9),
    b = 13 + (Math.floor(seed / 13) % 15),
    c = 2 + (Math.floor(seed / 251) % 8);
  const n = 30 + (seed % 69),
    x = a * b,
    y = b * c;
  let position = seed % 4;
  function mc(topic: string, prompt: string, key: string, others: string[], why: string): Question {
    const options = others.slice();
    position = (position + 3) % 4;
    options.splice(position, 0, key);
    return { topic, kind: "MCQ", prompt, options, key: "ABCD"[position], why };
  }
  function calc(topic: string, prompt: string, value: number, why: string, unit = "") {
    const step = Math.max(1, Math.floor(Math.abs(value) / 7));
    const offsets = value > step ? [-step, step * 2, step] : [step * 2, step, step * 3];
    const opt = (v: number) => String(v) + (unit ? " " + unit : "");
    return mc(
      topic,
      prompt,
      opt(value),
      offsets.map((d) => opt(value + d)),
      why,
    );
  }
  function written(topic: string, prompt: string, key: string, why: string, long = false): Question {
    return { kind: long ? "Descriptive" : "Short", topic, prompt, key, why, options: [] };
  }
  const rate = calc(
    "Percentages",
    `A register grows from ${b * 100} entries to ${b * (100 + a)}. What is the percentage increase?`,
    a,
    `The change is ${x}. Use the original total as the denominator. Dividing ${x} by ${100 * b} and multiplying by 100 gives ${a}%. Using the final total would measure a different ratio.`,
    "%",
  );
  const ratio = calc(
    "Proportion",
    `Two groups share ${b * (a + c)} tokens in the ratio ${a} to ${c}. How many go to the first group?`,
    x,
    `The total represents ${a + c} equal parts. Each part is worth ${b} tokens. Take ${a} parts to get ${x}, leaving ${y} for the other group.`,
  );
  const time = calc(
    "Rates",
    `At a steady pace, ${a} operators process ${x} records in one hour. How many records can ${a + c} equally fast operators process in three hours?`,
    (a + c) * b * 3,
    `One operator handles ${x} ÷ ${a} = ${b} records per hour. Multiply by ${a + c} operators and three hours. There are no breaks or shared bottlenecks in this model.`,
  );
  const sequence = calc(
    "Patterns",
    `A series follows a constant second difference. Find the next term after ${b}, ${b + a}, ${b + 2 * a + c}, ${b + 3 * a + 3 * c}.`,
    b + 4 * a + 6 * c,
    `Successive gaps are ${a}, ${a + c} and ${a + 2 * c}. Each gap grows by ${c}, so add ${a + 3 * c} to ${b + 3 * a + 3 * c} to get ${b + 4 * a + 6 * c}.`,
  );
  const logic = mc(
    "Deduction",
    `Every one of ${n} complete files has a stamp. No stamped file awaits verification. What follows?`,
    "None of the complete files awaits verification",
    [
      "Every stamped file is complete",
      "Exactly " + n + " files have stamps",
      "Every verified file is complete",
    ],
    "Chain the two conditions. A complete file has a stamp, so it cannot be awaiting verification. The converse is unsupported because incomplete files could also have stamps.",
  );
  const english = mc(
    "Agreement",
    `Select the verb. Each of the ${n} candidates ___ required to attach a photograph.`,
    "is",
    ["are", "have", "were"],
    "The subject is the singular pronoun 'each'. The plural noun inside the phrase beginning with 'of' does not control agreement. The passive form needs 'is required'.",
  );
  const evidence = mc(
    "Inference",
    `A survey of ${x} evening visitors found ${b} who preferred morning hours. Which statement is justified?`,
    `One in ${a} respondents preferred mornings`,
    [
      "Most visitors prefer mornings",
      "No morning visitors support evening hours",
      "The population has the same preference as the sample",
    ],
    `The sample fraction is ${b}/${x} = 1/${a}. Only evening visitors were surveyed, so extending the result to all visitors would introduce selection bias.`,
  );
  const average = calc(
    "Mean",
    `The mean of ${a} values is ${b}. One more value, ${b + (a + 1) * c}, is added. Find the new mean.`,
    b + c,
    `The original total is ${x}. The new total is ${(b + c) * (a + 1)} spread over ${a + 1} values. Dividing gives ${b + c}. An average of the two means would ignore group size.`,
  );
  const probability = mc(
    "Probability",
    `A bag has ${a} red and ${b} blue counters. Two are drawn without replacement. What is the probability of two reds?`,
    `${a * (a - 1)}/${(a + b) * (a + b - 1)}`,
    [`${a * a}/${(a + b) ** 2}`, `${b * (b - 1)}/${(a + b) * (a + b - 1)}`, `${a}/${a + b}`],
    `The first red has probability ${a}/${a + b}. Given that result, only ${a - 1} red counters remain among ${a + b - 1}. Multiply those two fractions. Keeping the original denominator would assume replacement.`,
  );
  const linear = calc(
    "Algebra",
    `Solve ${a}t + ${c} = ${x + c} for t.`,
    b,
    `Subtract ${c} on both sides to leave ${a}t = ${x}. Divide by ${a} to obtain ${b}. Substituting gives ${x} + ${c} = ${x + c}.`,
  );
  const quad = calc(
    "Quadratics",
    `The roots of t² − ${a + b}t + ${x} = 0 are u and v. Evaluate u² + v².`,
    a * a + b * b,
    `Matching coefficients gives u + v = ${a + b} and uv = ${x}. Expand (u + v)² and subtract 2uv. The result is ${(a + b) ** 2} − ${2 * x} = ${a * a + b * b}.`,
  );
  const derivative = calc(
    "Differentiation",
    `If f(t) = ${a}t³ − ${b}t, find the slope at t = ${c}.`,
    3 * a * c * c - b,
    `The power rule gives f′(t) = ${3 * a}t² − ${b}. Substitute ${c} only after differentiating. This yields ${3 * a * c * c} − ${b} = ${3 * a * c * c - b}.`,
  );
  const integral = calc(
    "Integration",
    `Evaluate the integral of ${2 * a}t + ${b} from 0 to ${c}.`,
    a * c * c + y,
    `An antiderivative is ${a}t² + ${b}t. The upper limit contributes ${a * c * c} + ${y}. Subtract the zero contribution at the lower limit to obtain ${a * c * c + y}.`,
  );
  const geometry = calc(
    "Geometry",
    `A rectangular frame measures ${b} by ${a} cm. Both dimensions increase by ${c} cm. Find the increase in area.`,
    c * (a + b + c),
    `The original area is ${x} cm². The new rectangle has area ${(b + c) * (a + c)} cm². Subtract the old area, including the square of side ${c} only once.`,
    "cm²",
  );
  const combinations = calc(
    "Counting",
    `How many unordered pairs can be selected from ${b} distinct objects?`,
    (b * (b - 1)) / 2,
    `There are ${b} choices then ${b - 1} remaining choices. The two orders of each pair describe the same selection. Divide ${b * (b - 1)} by two.`,
  );
  const energy = calc(
    "Mechanics",
    `A ${2 * a} kg object moves at ${c} m/s. Calculate its kinetic energy.`,
    a * c * c,
    `Use one half times mass times speed squared. Half the mass is ${a} kg and speed squared is ${c * c}. Multiplying gives ${a * c * c} joules, not the momentum.`,
    "J",
  );
  const circuit = calc(
    "Circuits",
    `A ${b} ohm resistor carries ${a} A of direct current. What power does it dissipate?`,
    a * x,
    `Ohm's law gives V = IR = ${x} V. Multiply by ${a} A to find power, ${x * a} W. The same result follows directly from I²R.`,
    "W",
  );
  const waves = calc(
    "Waves",
    `A wave travels at ${x} m/s with wavelength ${a} m. Find its frequency.`,
    b,
    `Each cycle advances one wavelength. Divide ${x} metres per second by ${a} metres per cycle to obtain ${b} cycles per second. Frequency is measured in hertz.`,
    "Hz",
  );
  const chem = calc(
    "Mole concept",
    `A sample contains ${44 * a} g of CO₂. Use 44 g/mol. How many moles of oxygen atoms does it contain?`,
    2 * a,
    `Divide ${44 * a} g by 44 g/mol to obtain ${a} mol of molecules. Each molecule contains two oxygen atoms. Multiply by two to get ${2 * a} mol of oxygen atoms.`,
    "mol",
  );
  const atoms = calc(
    "Atomic structure",
    `An ion with atomic number ${b} has charge +${c > 3 ? 2 : 1}. How many electrons remain?`,
    b - (c > 3 ? 2 : 1),
    `The atomic number counts protons, so a neutral atom has ${b} electrons. Each positive charge means one missing electron. Subtract ${c > 3 ? 2 : 1} from ${b}.`,
  );
  const biology = calc(
    "Inheritance",
    `For a single gene with complete dominance, Aa is crossed with Aa. Out of ${4 * n} offspring, how many are expected to show the recessive trait?`,
    n,
    `Each parent transmits a with probability one half. Both must do so for aa, giving one quarter. Multiply ${4 * n} by one quarter. This is an expectation, not a guarantee.`,
  );
  const ecology = calc(
    "Population density",
    `An ecologist counts ${x} trees on ${a} hectares. Under the same density assumption, how many trees would be expected on ${a + c} hectares?`,
    (a + c) * b,
    `Divide ${x} trees by ${a} hectares to estimate ${b} per hectare. Multiply by ${a + c}. This projection assumes comparable habitat and sampling effort.`,
  );
  const scale = calc(
    "Scale drawing",
    `At scale 1 to ${b * 100}, a wall measures ${a} cm on a plan. How long is the actual wall?`,
    x,
    `One centimetre represents ${b * 100} centimetres, or ${b} metres. Multiply by the drawn length of ${a} cm. The scale relates lengths, so it is not squared.`,
    "m",
  );
  const stats = calc(
    "Variance",
    `Find the population variance of ${b - a}, ${b}, ${b + a}, ${b - a}, ${b + a} and ${b}. Give the result multiplied by 3.`,
    2 * a * a,
    `The mean is ${b}. Four deviations have magnitude ${a} and two are zero. Divide their squared sum, ${4 * a * a}, by six, then multiply by three to get ${2 * a * a}.`,
  );
  return {
    e,
    seed,
    a,
    b,
    c,
    n,
    x,
    y,
    mc,
    calc,
    written,
    rate,
    ratio,
    time,
    sequence,
    logic,
    english,
    evidence,
    average,
    probability,
    linear,
    quad,
    derivative,
    integral,
    geometry,
    combinations,
    energy,
    circuit,
    waves,
    chem,
    atoms,
    biology,
    ecology,
    scale,
    stats,
  };
}
export type Kit = ReturnType<typeof exercise>;
