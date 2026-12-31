import type { Kit } from "./exercises";
import type { Question } from "./papers";

type Passage = [string, string, string, string, string, string, string];
// A short original reading with glosses and a transformation task.
const readings: Record<string, Passage> = {
  DELF: [
    "Le jeudi, Léa va au marché à vélo parce que le bus est trop cher.",
    "Léa",
    "Le jeudi",
    "au marché",
    "à vélo",
    "parce que le bus est trop cher",
    "Le jeudi, Léa ne va pas au marché à vélo.",
  ],
  "Goethe Zertifikat": [
    "Am Freitag fährt Paul mit dem Zug nach Berlin, weil er seine Schwester besucht.",
    "Paul",
    "Am Freitag",
    "nach Berlin",
    "mit dem Zug",
    "weil er seine Schwester besucht",
    "Am Freitag fährt Paul nicht nach Berlin.",
  ],
  TestDaF: [
    "Im Herbst reist die Forscherin mit der Bahn nach Bonn, um Daten zu prüfen.",
    "die Forscherin",
    "Im Herbst",
    "nach Bonn",
    "mit der Bahn",
    "um Daten zu prüfen",
    "Im Herbst reist die Forscherin nicht nach Bonn.",
  ],
  JLPT: [
    "月曜日に田中さんは本を借りるためにバスで図書館へ行きます。",
    "田中さん",
    "月曜日に",
    "図書館へ",
    "バスで",
    "本を借りるために",
    "月曜日に田中さんは図書館へ行きません。",
  ],
  HSK: [
    "星期六小王为了买书坐地铁去市中心。",
    "小王",
    "星期六",
    "市中心",
    "坐地铁",
    "为了买书",
    "星期六小王不去市中心。",
  ],
};
export function language(k: Kit): Question[] {
  const { e, n, a, b, written, mc, english } = k;
  const row = readings[e.name];
  if (row) {
    const [passage, person, when, where, how, why, negative] = row;
    const find = (topic: string, key: string, other: string[], clue: string) =>
      mc(topic, `“${passage}” Which expression identifies the ${topic.toLowerCase()}?`, key, other, clue);
    return [
      find(
        "Traveller",
        person,
        [when, where, how],
        `Locate who performs the movement. “${person}” names that person. The other phrases describe a time, destination or means of travel.`,
      ),
      find(
        "Time",
        when,
        [person, where, how],
        `“${when}” sets the time of the trip. It answers when the person travels and can be separated from the part describing the route.`,
      ),
      find(
        "Destination",
        where,
        [how, why, person],
        `Follow the motion verb to its endpoint. “${where}” is the place reached. “${how}” tells us how the person gets there.`,
      ),
      find(
        "Means of travel",
        how,
        [where, when, why],
        `“${how}” identifies the transport used. Keep it separate from the destination “${where}” and the reason for making the trip.`,
      ),
      find(
        "Reason or purpose",
        why,
        [where, how, when],
        `“${why}” supplies the motivation for the action. Removing that phrase leaves the journey intelligible but removes the explanation of why it happens.`,
      ),
      written(
        "Negation",
        `“${passage}” Rewrite the main clause in the negative, keeping the person, time and destination. You may omit other details.`,
        negative,
        `Keep “${person}” as the subject. Negate the journey itself and preserve “${when}”. Compare the negative verb construction with the positive one in the source.`,
      ),
    ];
  }
  const hospital = e.name === "OET";
  const subject = hospital
    ? "clinic"
    : /TOEFL/.test(e.name)
      ? "campus library"
      : /PTE/.test(e.name)
        ? "lecture hall"
        : "community centre";
  const passage = `The ${subject} will open at ${a} am on weekdays. Weekend hours remain under review. Of ${n} respondents, ${b} asked for Sunday opening.`;
  const read = mc(
    "Reading",
    `${passage} Which claim follows?`,
    "The Sunday schedule is undecided",
    ["Sunday opening is confirmed", "Weekend closure is permanent", "Everyone wants Sunday opening"],
    "Separate a request from an approved change. The time applies to weekdays only. The phrase 'under review' leaves both weekend outcomes possible.",
  );
  const edit = mc(
    "Cohesion",
    `Choose the connector. The ${subject} received ${b} requests for Sunday opening. ___, it has yet to confirm its weekend hours.`,
    "Nevertheless",
    ["For instance", "In other words", "Similarly"],
    "The second clause frustrates an expectation raised by the first. A contrastive adverb links them. An example or restatement would imply the second sentence repeats the first idea.",
  );
  const summary = written(
    "Summary",
    `${passage} Summarise in one sentence without guessing the outcome.`,
    `The ${subject} will open at ${a} am on weekdays, while weekend hours are still undecided despite requests.`,
    "Keep the confirmed change distinct from the proposal. Use a contrast clause to link them. Do not infer a majority or promise a date from the number of respondents.",
  );
  const register = written(
    "Register",
    `Change 'Tell me when the ${subject} opens!' into a polite indirect question.`,
    `Could you tell me when the ${subject} opens?`,
    "Place the request in a modal question. After 'when', use statement order with the subject before 'opens'. Do not repeat auxiliary inversion inside the indirect clause.",
  );
  const task = written(
    hospital ? "Patient communication" : "Writing",
    `${passage} Write a short reply to a visitor planning to come on Sunday. Offer an alternative and explain what remains uncertain.`,
    `Thank you for asking. Sunday access is still under review. You can visit on a weekday from ${a} am, or contact us before travelling.`,
    "Address the visitor directly, then state what is known. The alternative must use confirmed hours. Finish with an action that avoids an unnecessary journey.",
    true,
  );
  return [read, edit, english, register, summary, task];
}
