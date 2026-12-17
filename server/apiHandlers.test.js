import assert from "node:assert/strict";
import { test } from "node:test";
import { handleApiRequest } from "./apiHandlers.js";

process.env.OPENAI_API_KEY = "";

function createDependencies(responseContent) {
  return {
    env: { OPENAI_API_KEY: "test-key" },
    fetchImpl: async (url, options) => {
      assert.equal(url, "https://api.openai.com/v1/chat/completions");
      assert.equal(options.headers.Authorization, "Bearer test-key");
      return {
        ok: true,
        json: async () => ({
          choices: [{ message: { content: responseContent } }],
        }),
      };
    },
  };
}

test("lesson endpoint keeps the four-step AI response", async () => {
  const dependencies = createDependencies(
    "Step one || Step two || Step three || Step four"
  );
  const result = await handleApiRequest(
    "/api/lesson",
    "POST",
    { topic: "plants", age: 8, language: "English" },
    dependencies
  );
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.steps, [
    "Step one",
    "Step two",
    "Step three",
    "Step four",
  ]);
});

test("lesson endpoint preserves its static fallback mode", async () => {
  const result = await handleApiRequest("/api/lesson", "POST", {
    topic: "world-cultures",
    mode: "static",
  });
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.steps.length, 4);
  assert.match(result.body.steps[0], /world cultures/);
});

test("interactive lessons request age- and subject-specific activities for every step", async () => {
  const steps = Array.from({ length: 4 }, (_, index) => ({
    text: `There are ${index + 1} apples.`,
    question: "What fruit is shown?",
    options: ["Apples", "Pears", "Bananas", "Oranges"],
    answer: "Apples",
    hint: "Look at the fruit named in this step.",
  }));
  let prompt;
  const dependencies = createDependencies(JSON.stringify({ steps }));
  const originalFetch = dependencies.fetchImpl;
  dependencies.fetchImpl = (url, options) => {
    prompt = JSON.parse(options.body).messages;
    return originalFetch(url, options);
  };
  const result = await handleApiRequest(
    "/api/lesson", "POST",
    { topic: "math", age: "4-6", language: "English", mode: "interactive" },
    dependencies
  );
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.steps, steps);
  assert.match(prompt[1].content, /math/);
  assert.match(prompt[1].content, /ages 4-6/);
  assert.match(prompt[1].content, /explicitly state or demonstrate the correct answer/);
  assert.doesNotMatch(prompt[1].content, /already practiced/);

  await handleApiRequest(
    "/api/lesson", "POST",
    { topic: "math", age: "4-6", mode: "interactive", avoid: ["What is 2+2?", 5] },
    dependencies
  );
  assert.match(prompt[1].content, /already practiced[^]*What is 2\+2\?/);
  assert.doesNotMatch(prompt[1].content, /\b5\b\]/);
});

test("interactive lessons reject invalid ages and malformed provider responses", async () => {
  const invalidAge = await handleApiRequest(
    "/api/lesson", "POST",
    { topic: "math", age: "18", mode: "interactive" },
    createDependencies("{}")
  );
  assert.equal(invalidAge.statusCode, 400);
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (message) => warnings.push(message);
  try {
    const invalidResponse = await handleApiRequest(
      "/api/lesson", "POST",
      { topic: "math", age: "7-9", mode: "interactive" },
      createDependencies('{"steps":["one","two","three","four"]}')
    );
    assert.equal(invalidResponse.statusCode, 503);
    assert.deepEqual(invalidResponse.body, { error: "Interactive lesson unavailable. Please try again." });
    assert.match(warnings[0], /\/api\/lesson unavailable/);
  } finally {
    console.warn = originalWarn;
  }
});

test("question endpoint validates and returns generated questions", async () => {
  const questions = Array.from({ length: 5 }, (_, index) => ({
    q: `Question ${index + 1}`,
    a: "Correct",
    options: ["Correct", "Choice two", "Choice three", "Choice four"],
  }));
  const result = await handleApiRequest(
    "/api/generate-question",
    "POST",
    { subject: "math", level: "level1", age: "8-10" },
    createDependencies(JSON.stringify(questions))
  );
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.body.questions, questions);
});

test("explanation endpoint falls back without requiring a configured key", async () => {
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (message) => warnings.push(message);
  let result;
  try {
    result = await handleApiRequest("/api/explain", "POST", {
      question: "Why?",
      answer: "Because",
    });
  } finally {
    console.warn = originalWarn;
  }
  assert.equal(result.statusCode, 200);
  assert.equal(
    result.body.explanation,
    'The correct answer is "Because". This is an important fact to remember.'
  );
  assert.deepEqual(warnings, ["OPENAI_API_KEY is missing."]);
});

test("explanation fallback logs safe OpenAI HTTP metadata only", async () => {
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (message) => warnings.push(message);
  let result;
  try {
    result = await handleApiRequest(
      "/api/explain",
      "POST",
      { question: "PRIVATE_QUESTION", answer: "PRIVATE_ANSWER" },
      {
        env: { OPENAI_API_KEY: "PRIVATE_API_KEY" },
        fetchImpl: async (url, options) => {
          assert.equal(url, "https://api.openai.com/v1/chat/completions");
          assert.equal(options.headers.Authorization, "Bearer PRIVATE_API_KEY");
          return {
            ok: false,
            status: 401,
            headers: new Headers({ "x-request-id": "req_test-123" }),
            json: async () => ({
              error: {
                code: "invalid_api_key",
                message: "PRIVATE_API_KEY PRIVATE_QUESTION PRIVATE_ANSWER",
              },
            }),
          };
        },
      }
    );
  } finally {
    console.warn = originalWarn;
  }

  assert.equal(result.statusCode, 200);
  assert.equal(
    result.body.explanation,
    'The correct answer is "PRIVATE_ANSWER". This is an important fact to remember.'
  );
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /\/api\/explain using fallback/);
  assert.match(warnings[0], /status=401/);
  assert.match(warnings[0], /providerErrorCode=invalid_api_key/);
  assert.match(warnings[0], /requestId=req_test-123/);
  assert.doesNotMatch(
    warnings[0],
    /PRIVATE_API_KEY|PRIVATE_QUESTION|PRIVATE_ANSWER|Bearer|message/
  );
});

test("translation preserves both current and legacy response keys", async () => {
  const text = '{"q":"What color?","a":"Blue"}';
  const result = await handleApiRequest(
    "/api/translate",
    "POST",
    { text, targetLang: "English" }
  );
  assert.deepEqual(result.body, { translation: text, translated: text });
});

test("Netlify Functions route all feature APIs and preserve fallbacks", async () => {
  const endpoints = [
    ["lesson", { topic: "plants" }, (body) => assert.equal(body.steps.length, 4)],
    [
      "generate-question",
      { subject: "math" },
      (body) => assert.ok(body.questions.length > 0),
    ],
    [
      "explain",
      { question: "Why?", answer: "Because" },
      (body) => assert.match(body.explanation, /Because/),
    ],
    [
      "translate",
      { text: '{"q":"hello"}', targetLang: "French" },
      (body) => assert.equal(body.translated, '{"q":"hello"}'),
    ],
  ];

  for (const [name, requestBody, verifyBody] of endpoints) {
    const { handler } = await import(`../netlify/functions/${name}.mjs`);
    const response = await handler({
      httpMethod: "POST",
      body: JSON.stringify(requestBody),
    });
    assert.equal(response.statusCode, 200, name);
    verifyBody(JSON.parse(response.body));
  }

  const { handler: lessonHandler } = await import("../netlify/functions/lesson.mjs");
  const interactive = await lessonHandler({
    httpMethod: "POST",
    body: JSON.stringify({ topic: "math", age: "4-6", mode: "interactive" }),
  });
  assert.equal(interactive.statusCode, 503);
  assert.match(JSON.parse(interactive.body).error, /unavailable/i);
  const malformed = await lessonHandler({
    httpMethod: "POST",
    body: "{",
  });
  assert.equal(malformed.statusCode, 400);

  const healthModule = await import("../netlify/functions/health.mjs");
  const health = await healthModule.handler({ httpMethod: "GET" });
  assert.equal(health.statusCode, 200);
  assert.equal(health.headers["Content-Type"], "text/plain; charset=utf-8");
  assert.equal(health.body, "Smart Kids Quiz API is running 🚀");

  const serviceModule = await import("../netlify/functions/chatgptService.mjs");
  const service = await serviceModule.handler({ httpMethod: "GET" });
  assert.equal(service.statusCode, 200);
  assert.equal(JSON.parse(service.body).status, "AI READY 🚀");
});

test("Vercel lesson adapter routes interactive lessons through the shared handler", async () => {
  const { default: handler } = await import("../api/lesson.js");
  const response = {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; },
  };
  await handler({ method: "POST", body: { topic: "math", age: "4-6", mode: "interactive" } }, response);
  assert.equal(response.statusCode, 503);
  assert.match(response.body.error, /unavailable/i);
});

test("local Express adapter exposes the shared API", async (t) => {
  const { default: app } = await import("./server.js");
  const server = app.listen(0);
  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.match(health.headers.get("content-type"), /text\/plain/);
  assert.equal(await health.text(), "Smart Kids Quiz API is running 🚀");

  const lesson = await fetch(`${baseUrl}/api/lesson`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "plants", mode: "static" }),
  });
  assert.equal(lesson.status, 200);
  assert.equal((await lesson.json()).steps.length, 4);
});

test("debug route reports key presence without revealing key fragments", async () => {
  const previous = process.env.OPENAI_API_KEY;
  let responseBody;
  try {
    process.env.OPENAI_API_KEY = "test-key-value";
    const { default: handler } = await import("../api/debug-env.js");
    handler({}, {
      status() {
        return this;
      },
      json(body) {
        responseBody = body;
      },
    });
  } finally {
    process.env.OPENAI_API_KEY = previous;
  }
  assert.deepEqual(responseBody, { hasKey: true });
});

test("AI diagnostic endpoints return generic errors without provider details", async () => {
  for (const [file, request] of [
    ["test-ai.js", { method: "GET" }],
    ["test-lesson.js", { method: "POST", body: { topic: "plants" } }],
  ]) {
    const { default: handler } = await import(`../api/${file}`);
    let responseBody;
    await handler(request, {
      status() {
        return this;
      },
      json(body) {
        responseBody = body;
      },
    });
    assert.equal(responseBody.success, false);
    assert.match(responseBody.error, /request failed/i);
    assert.equal("stack" in responseBody, false);
  }
});
