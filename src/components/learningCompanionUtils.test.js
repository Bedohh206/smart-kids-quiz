import test from "node:test";
import assert from "node:assert/strict";
import { educationalOverviews } from "../data/educationalOverviews.js";
import { companionTopics, makePracticeQuestion, parseProgress, voiceChoice } from "./learningCompanionUtils.js";

test("each quiz subject has practice questions that cycle through its concepts", () => {
  assert.equal(companionTopics.length, 21);
  for (const topic of companionTopics) {
    const concepts = educationalOverviews[topic].concepts;
    for (let index = 0; index < concepts.length; index += 1) {
      const question = makePracticeQuestion(topic, index);
      assert.equal(question.answer, concepts[index][0]);
      assert.ok(question.prompt.includes(concepts[index][1]));
      assert.ok(question.options.includes(question.answer));
      assert.equal(question.options.length, 4);
    }
    assert.deepEqual(makePracticeQuestion(topic, concepts.length), makePracticeQuestion(topic, 0));
  }
  assert.throws(() => makePracticeQuestion("unknown", 0));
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
  assert.equal(voiceChoice("my name is Sam", options), null);
  assert.equal(voiceChoice("five", options), null);
});
