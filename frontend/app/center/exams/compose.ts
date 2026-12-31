import type { Exam } from "./catalog";
import type { Question } from "./papers";
import { exercise, type Kit } from "./exercises";
import { technical } from "./technical";
import { finance } from "./finance";
import { legal, publicService, pedagogy } from "./civic";
import { school, research, medicine } from "./study";
import { language } from "./languages";

function creative(k: Kit): Question[] {
  const { e, a, b, c, scale, geometry, mc, written } = k;
  const theme = /NIFT/.test(e.name)
    ? "fabric collection"
    : /Performing/.test(e.name)
      ? "stage performance"
      : /Fine/.test(e.name)
        ? "gallery exhibition"
        : "design fair";
  const visual = written(
    "Visual hierarchy",
    `Sketch a poster for a ${theme} readable from ${a} metres. Explain the reading order.`,
    "Lead with the title, follow with the date and venue, then provide a contact.",
    "Use scale and contrast to establish hierarchy. At distance, the title must remain recognisable. Test the sketch at thumbnail size to see whether the date still stands out.",
    true,
  );
  const access = mc(
    "Accessible design",
    `A guide to a ${theme} has ${c} routes distinguished only by colour. Which improvement survives monochrome printing?`,
    "Add distinct shapes and route labels",
    ["Increase saturation", "Use lighter tints of one hue", "Remove the legend"],
    "Converting the guide to grey can collapse different colours to the same value. Shapes and labels encode the distinction independently. Recheck the legend in monochrome.",
  );
  const sequence = written(
    "Storyboarding",
    `Plan three frames showing a visitor arriving at a ${theme} and finding seat ${b}.`,
    "Establish the entrance, show the numbered aisle and end with the seat label.",
    "Move from a wide view to a detail. Keep the direction of travel consistent so the audience can connect frames. The final number resolves the wayfinding problem.",
  );
  const critique = written(
    "Critique",
    `Only ${a} of ${b} visitors locate an exit icon on a prototype map. Propose one design change and one test.`,
    "Increase contrast around the exit symbol and compare search times on matched maps.",
    "Change one feature to isolate its effect. Give different groups the same task and compare completion as well as speed. A faster wrong answer does not demonstrate improvement.",
  );
  return [visual, scale, access, sequence, geometry, critique];
}
function aptitude(k: Kit): Question[] {
  const {
    e,
    seed,
    a,
    b,
    c,
    mc,
    calc,
    written,
    english,
    logic,
    rate,
    ratio,
    evidence,
    probability,
    sequence,
    average,
    quad,
    linear,
  } = k;
  const size = 100 + (seed % 5003);
  const chart = calc(
    "Data interpretation",
    `A table lists ${size * b * 100} applicants for stream A and ${size * (b + c) * 100} for B. Exactly ${a}% of each group receives an offer. How many more offers are made in B?`,
    size * c * a,
    `Subtract the two group sizes first to get ${size * c * 100}. Apply the common rate ${a}/100 to this difference to obtain ${size * c * a}. Applying the rate to the combined total would give both groups' offers.`,
  );
  const project = calc(
    "Critical path",
    `A project starts with parallel tasks lasting ${a} and ${b} days. Both must finish before a final task of ${c} days. Find minimum duration.`,
    b + c,
    `The longer branch controls the start of the final task. Take the maximum of ${a} and ${b}, then add ${c}. Adding both branches would incorrectly assume serial work.`,
  );
  const conflict = mc(
    "Ethical judgement",
    `A reviewer knows one of ${b} applicants personally. A rule requires disclosure and reassignment. What should the reviewer do?`,
    "Notify the coordinator and withdraw from that assessment",
    [
      "Mark anonymously without disclosure",
      "Give the candidate an average mark",
      "Share the file with a friend",
    ],
    "Both parts of the rule apply. Disclosure creates a record and reassignment removes the conflict. Anonymous scoring alone cannot address a relationship already known to the reviewer.",
  );
  const brief = written(
    "Professional communication",
    `A review covered ${b} records and found ${a} with incomplete checks. Explain the issue to a supervisor and propose a control.`,
    `Report the ${a} gaps, assign follow-up and introduce a documented check.`,
    "Name the sample and the missing action. Explain why the gap matters, assign responsibility and specify how a second reviewer will verify closure. Do not infer results for other files.",
    true,
  );
  if (/PMP|Professional qualification/.test(e.name))
    return [project, conflict, chart, evidence, logic, brief];
  if (e.field === "Management" || /GMAT|GRE|ALES/.test(e.name))
    return [
      chart,
      logic,
      evidence,
      /XAT/.test(e.name) ? conflict : probability,
      quad,
      /GMAT|GRE/.test(e.name) ? linear : project,
    ];
  if (/ICAR/.test(e.name)) return [k.biology, k.ecology, k.chem, k.stats, evidence, probability];
  if (/Postgraduate|CUET PG|Kaoyan/.test(e.name))
    return [chart, k.stats, evidence, probability, logic, k.combinations];
  if (/ACT|UPCAT|ENEM|YKS|Suneung|Common Test|Panhellenic|UTME|FUVEST|UNAM/.test(e.name))
    return [english, quad, evidence, chart, seed % 2 ? k.energy : k.biology, linear];
  return [
    chart,
    english,
    evidence,
    seed % 2 ? sequence : logic,
    seed % 3 ? ratio : average,
    seed % 2 ? linear : rate,
  ];
}

// Match specialist routes before their wider recruitment or academic family.
export function compose(e: Exam): Question[] {
  const k = exercise(e);
  const title = e.name;
  if (
    /IT Officer|DGCA|AMIE|AP Calculus|AP Computer|Science Olympiad|Cyber Olympiad|Diploma entrance|IMU CET|TIFR|JEST|IIT JAM|IISER|NEST|NIMCET|STEP Mathematics|ISRO|DRDO|BARC|RRB (JE|Technician)|Agniveervayu/.test(
      title,
    )
  )
    return technical(k);
  if (/Law Officer|legal officer|Registered Valuer/.test(title))
    return /Valuer/.test(title) ? finance(k) : legal(k);
  if (
    /Commerce|finance and accounts|human resources|EPFO|Economic Service|Statistical Service|^REC |^PFC /.test(
      title,
    )
  )
    return finance(k);
  if (/English Olympiad|Literacy Test/.test(title)) return language(k);
  if (
    /eligibility test|NET|PhD|Doctoral|dissertation|practicals|JRF|Erasmus|semester exams/.test(title) &&
    e.field !== "Vocational"
  )
    return research(k);
  switch (e.field) {
    case "Engineering":
    case "Vocational":
    case "PSU recruitment":
      return technical(k);
    case "School":
      return school(k);
    case "Banking & finance":
      return finance(k);
    case "Health sciences":
      return medicine(k);
    case "Teaching":
      return pedagogy(k);
    case "Civil services":
    case "Government jobs":
    case "Defence":
    case "Academy":
      return publicService(k);
    case "Judiciary":
    case "Law":
      return legal(k);
    case "Design & arts":
      return creative(k);
    case "Languages":
      return language(k);
    case "Professional":
      return e.template ? aptitude(k) : medicine(k);
    default:
      return aptitude(k);
  }
}
