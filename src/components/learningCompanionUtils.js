import { educationalOverviews } from "../data/educationalOverviews.js";

export const companionTopics = Object.keys(educationalOverviews).filter(
  (topic) => topic !== "learn" && topic !== "mini-games"
);
export const companionProgressKey = "smartKidsCompanionProgress";

export async function requestCompanionJson(url, body, controller, timeoutMs = 30000, fetchImpl = fetch) {
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Request failed");
    return await response.json();
  } catch (error) {
    if (timedOut) {
      const timeoutError = new Error("Request timed out");
      timeoutError.name = "TimeoutError";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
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
  const exact = options.find((option) => option.toLowerCase() === text);
  if (exact) return exact;
  const numbers = ["one", "two", "three", "four"];
  const number = numbers.indexOf(text);
  const index = number >= 0 ? number : /^[1-4]$/.test(text) ? Number(text) - 1 : -1;
  if (index >= 0) return options.find((option) => option.trim() === String(index + 1)) || options[index] || null;
  return null;
}
