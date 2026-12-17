import { educationalOverviews } from "../data/educationalOverviews.js";

export const companionTopics = Object.keys(educationalOverviews).filter(
  (topic) => topic !== "learn" && topic !== "mini-games"
);
export const companionProgressKey = "smartKidsCompanionProgress";

export function makePracticeQuestion(topic, completed) {
  const concepts = educationalOverviews[topic]?.concepts;
  if (!concepts || concepts.length < 2) throw new Error("Practice topic unavailable");
  const index = completed % concepts.length;
  return {
    prompt: `Which term matches this description? ${concepts[index][1]}`,
    options: concepts.map(([term]) => term),
    answer: concepts[index][0],
  };
}

export function parseProgress(raw) {
  if (raw === null) return {};
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Invalid companion progress");
  }
  const result = {};
  for (const [topic, value] of Object.entries(parsed)) {
    if (!companionTopics.includes(topic) || !Number.isSafeInteger(value) || value < 0) {
      throw new Error("Invalid companion progress");
    }
    result[topic] = value;
  }
  return result;
}

export function voiceChoice(transcript, options) {
  const text = transcript.trim().toLowerCase().replace(/[.!?]$/g, "");
  const numbers = ["one", "two", "three", "four"];
  const number = numbers.indexOf(text);
  const index = number >= 0 ? number : /^[1-4]$/.test(text) ? Number(text) - 1 : -1;
  if (index >= 0) return options[index] || null;
  return options.find((option) => option.toLowerCase() === text) || null;
}
