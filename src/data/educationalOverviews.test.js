import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import EducationalOverview from "../components/EducationalOverview.js";
import { educationalOverviews, overviewClosing } from "./educationalOverviews.js";

test("every sitemap quiz and both learning pages have complete overviews", () => {
  const sitemap = readFileSync(new URL("../../public/sitemap.xml", import.meta.url), "utf8");
  const quizTopics = [...sitemap.matchAll(/<loc>https:\/\/smartkidsquiz\.app\/quiz\/([^<]+)<\/loc>/g)]
    .map((match) => match[1]);
  assert.equal(quizTopics.length, 21);
  assert.deepEqual(
    Object.keys(educationalOverviews).sort(),
    [...quizTopics, "learn", "mini-games"].sort()
  );

  for (const [topic, content] of Object.entries(educationalOverviews)) {
    assert.equal(content.concepts.length, 4, topic);
    const text = [
      content.title, content.intro, ...content.concepts.flat(), content.tips, overviewClosing,
    ].join(" ");
    const words = text.trim().split(/\s+/).length;
    assert.ok(words >= 200 && words <= 300, `${topic}: ${words} words`);
    const html = renderToStaticMarkup(React.createElement(EducationalOverview, { topic }));
    assert.ok(html.includes(renderToStaticMarkup(React.createElement("p", null, content.intro))), topic);
    assert.ok(html.includes("Tips for parents and teachers"), topic);
    for (const [term] of content.concepts) assert.ok(html.includes(term), `${topic}: ${term}`);
  }
});

test("unknown topics do not render an overview", () => {
  assert.equal(renderToStaticMarkup(React.createElement(EducationalOverview, { topic: "unknown" })), "");
});
