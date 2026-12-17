import test from "node:test";
import assert from "node:assert/strict";
import { parseProgress, requestCompanionJson, voiceChoice } from "./learningCompanionUtils.js";
import { isInteractiveLesson } from "../data/interactiveLesson.js";

test("interactive lessons require four complete steps with distinct choices and a valid answer", () => {
  const step = {
    text: "Two apples and one apple make three apples.",
    question: "How many apples are there?",
    options: ["One", "Two", "Three", "Four"],
    answer: "Three",
    hint: "Count the apples together.",
  };
  const steps = Array.from({ length: 4 }, () => ({ ...step }));
  assert.equal(isInteractiveLesson(steps), true);
  assert.equal(isInteractiveLesson(steps.slice(0, 3)), false);
  for (const invalid of [
    { ...step, text: "" },
    { ...step, question: "" },
    { ...step, hint: "" },
    { ...step, options: ["One", "Two", "Two", "Four"] },
    { ...step, options: ["One", "Two", " three ", "Three"] },
    { ...step, answer: "Five" },
  ]) {
    assert.equal(isInteractiveLesson([invalid, ...steps.slice(1)]), false);
  }
});

test("progress accepts only nonnegative completion counts for known topics", () => {
  assert.deepEqual(parseProgress(null), {});
  assert.deepEqual(parseProgress('{"math":3,"science":0}'), { math: 3, science: 0 });
  for (const raw of ["not json", "null", "[]", '{"math":-1}', '{"math":1.5}', '{"name":1}', '{"math":"2"}']) {
    assert.throws(() => parseProgress(raw), raw);
  }
});

test("voice answers accept a choice number or an exact term without guessing", () => {
  const options = ["Habitat", "Climate", "Culture", "Continent"];
  assert.equal(voiceChoice("two.", options), "Climate");
  assert.equal(voiceChoice(" 3 ", options), "Culture");
  assert.equal(voiceChoice("hABiTat", options), "Habitat");
  assert.equal(voiceChoice("3", ["4", "3", "1", "2"]), "3");
  assert.equal(voiceChoice("three", ["4", "3", "1", "2"]), "3");
  assert.equal(voiceChoice("my name is Sam", options), null);
  assert.equal(voiceChoice("five", options), null);
});

test("companion requests time out even while waiting for the response body", async () => {
  const controller = new AbortController();
  const fetchImpl = async (_url, { signal }) => ({
    ok: true,
    json: () => new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }),
  });
  await assert.rejects(
    requestCompanionJson("/api/lesson", {}, controller, 20, fetchImpl),
    { name: "TimeoutError" }
  );
  assert.equal(controller.signal.aborted, true);
});

test("canceling a companion request is distinct from a timeout", async () => {
  const controller = new AbortController();
  const fetchImpl = (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
  });
  const request = requestCompanionJson("/api/lesson", {}, controller, 1000, fetchImpl);
  controller.abort();
  await assert.rejects(request, { name: "AbortError" });
});
