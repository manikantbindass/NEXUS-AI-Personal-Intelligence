import { API } from "../../api";
import type { Paper, Question } from "./papers";

async function post(path: string, headers: Record<string, string>, body: BodyInit) {
  const result = await fetch(API + "/dashboard/tests/" + path, {
    method: "POST",
    credentials: "include",
    signal: AbortSignal.timeout(40000),
    headers: { "X-Nexus-Request": "1", ...headers },
    body,
  });
  if (result.status === 401) window.location.replace("/login");
  if (result.status === 402) window.location.replace("/membership");
  if (!result.ok) throw Error((await result.json().catch(() => null))?.detail || "Please try again.");
  return result;
}
export async function extract(file: File): Promise<string> {
  if (file.size > 3 * 1024 * 1024) throw Error("Choose a file up to 3 MiB.");
  const result = await post(
    "material",
    { "X-Filename": encodeURIComponent(file.name), "Content-Type": file.type || "application/octet-stream" },
    file,
  );
  return (await result.json()).text;
}
export async function download(exam: string, paper: Paper, solutions: boolean) {
  const response = await post(
    "pdf",
    { "Content-Type": "application/json" },
    JSON.stringify({ exam, paper, solutions }),
  );
  const url = URL.createObjectURL(await response.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download =
    exam.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 54) +
    (solutions ? " - with answers" : " - practice") +
    ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export const modes = ["Mixed", "MCQ", "Short", "Descriptive"] as const;
export type Mode = (typeof modes)[number];
const skip = new Set(
  "that have this with from which more some other into these their were there where when then than often also only between because about during before after first following called known through using such under over each while being will they them what does many most made when used very come take make includes include should would could must different means sample answer".split(
    " ",
  ),
);
function terms(text: string) {
  return Array.from(new Set(text.match(/[\p{L}][\p{L}\p{M}-]{3,40}/gu) ?? []))
    .filter((w) => !skip.has(w.toLowerCase()))
    .sort((a, b) => b.length - a.length);
}

export function fromNotes(text: string, mode: Mode, offset = 0): Paper {
  const chunks = [
    ...new Set(
      text
        .slice(0, 100000)
        .replace(/\r/g, "")
        .split(/\n{2,}|(?<=[.?!。।])\s+|\n(?=[•*-] )/u)
        .flatMap((s) => (s.length > 360 ? s.split("\n") : s))
        .map((s) => s.replace(/\s+/g, " ").trim())
        .filter((s) => s.length >= 22 && s.length <= 400),
    ),
  ];
  const rows = chunks.map((s, i) => ({ s, i, words: terms(s) })).filter((r) => r.words.length);
  if (!rows.length)
    throw Error(
      "Use selectable text with complete sentences of 22–400 characters. Try pasting a short section.",
    );
  const pool = Array.from(new Set(rows.flatMap((r) => r.words).map((w) => w.toLowerCase())));
  const questions: Question[] = [];
  for (let n = 0; n < rows.length && questions.length < 6; n++) {
    const { s, i, words } = rows[(n + offset) % rows.length];
    const kind = mode === "Mixed" ? (["MCQ", "Short", "Descriptive"] as const)[questions.length % 3] : mode;
    const answer = words[0].toLowerCase();
    const topic = "Your notes · excerpt " + (i + 1);
    const alternatives: string[] = [];
    if (kind === "MCQ") {
      const sentence = s.toLowerCase();
      for (const word of pool) {
        if (!sentence.includes(word)) alternatives.push(word);
        if (alternatives.length === 3) break;
      }
    }
    if (kind === "MCQ" && alternatives.length === 3) {
      const index = (i * 3 + 1) % 4;
      alternatives.splice(index, 0, answer);
      const blank = s.replace(new RegExp(words[0], "giu"), "_____");
      questions.push({
        topic,
        kind,
        options: alternatives,
        key: "ABCD"[index],
        prompt: "Which word completes the source sentence? “" + blank + "”",
        why: s,
      });
    } else if (kind !== "MCQ" || mode === "Mixed") {
      const long = kind === "Descriptive";
      questions.push({
        topic,
        kind: long ? "Descriptive" : "Short",
        options: [],
        key: s,
        prompt: long
          ? "Explain the role of “" +
            words[0] +
            "” in this passage. Give an example and discuss one limitation. “" +
            s +
            "”"
          : "In one or two sentences, recall what your notes say about “" +
            words[0] +
            "”" +
            (words[1] ? " in connection with “" + words[1] + "”" : "") +
            ".",
        why: long
          ? "Compare your explanation with the excerpt. Check the example and limitation against your course material."
          : "Compare the key relationship and facts with this excerpt.",
      });
    }
  }
  if (!questions.length)
    throw Error("Add more distinct sentences for MCQ distractors or choose short answers.");
  return { label: "Private notes · " + mode + " practice", questions };
}
