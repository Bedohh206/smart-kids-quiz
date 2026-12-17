import { isInteractiveLesson } from "../src/data/interactiveLesson.js";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";

class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

class MissingOpenAIKeyError extends Error {}

class OpenAIHttpError extends Error {
  constructor(status, providerErrorCode, requestId) {
    super("OpenAIHttpError");
    this.status = status;
    this.providerErrorCode = providerErrorCode;
    this.requestId = requestId;
  }
}

function safeProviderIdentifier(value) {
  return typeof value === "string" &&
    value.length <= 100 &&
    /^[A-Za-z0-9_.-]+$/.test(value)
    ? value
    : undefined;
}

async function getProviderErrorCode(response) {
  try {
    const data = await response.json();
    return safeProviderIdentifier(data?.error?.code);
  } catch {
    return undefined;
  }
}

function getText(body, field, fallback) {
  const value = body[field] ?? fallback;
  if (typeof value !== "string" || !value.trim() || value.length > 2000) {
    throw new ApiError(400, `A valid ${field} is required.`);
  }
  return value.trim();
}

function parseJsonContent(content) {
  const normalized = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    return JSON.parse(normalized);
  } catch {
    return null;
  }
}

function staticSteps(topic) {
  const safeTopic = String(topic || "this topic")
    .replace(/[-_]/g, " ")
    .slice(0, 200);
  return [
    `Learn what ${safeTopic} is.`,
    `See one example of ${safeTopic}.`,
    `Try a short activity about ${safeTopic}.`,
    `Review what you learned about ${safeTopic}.`,
  ];
}

async function askOpenAI(messages, { env, fetchImpl }) {
  if (
    typeof env.OPENAI_API_KEY !== "string" ||
    !env.OPENAI_API_KEY.trim()
  ) {
    throw new MissingOpenAIKeyError();
  }
  const response = await fetchImpl(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.4,
    }),
  });
  if (!response.ok) {
    const status =
      Number.isInteger(response.status) &&
      response.status >= 100 &&
      response.status <= 599
        ? response.status
        : undefined;
    const requestId = safeProviderIdentifier(
      response.headers?.get?.("x-request-id")
    );
    const providerErrorCode = await getProviderErrorCode(response);
    throw new OpenAIHttpError(status, providerErrorCode, requestId);
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("OpenAIResponseEmpty");
  }
  return content.trim();
}

function logFallback(path, error, action = "using fallback") {
  if (error instanceof MissingOpenAIKeyError) {
    console.warn("OPENAI_API_KEY is missing.");
    return;
  }
  if (error instanceof OpenAIHttpError) {
    const details = [
      error.status === undefined ? undefined : `status=${error.status}`,
      error.providerErrorCode
        ? `providerErrorCode=${error.providerErrorCode}`
        : undefined,
      error.requestId ? `requestId=${error.requestId}` : undefined,
    ].filter(Boolean);
    console.warn(
      `${path} ${action} (OpenAI HTTP error${details.length ? `; ${details.join("; ")}` : ""}).`
    );
    return;
  }
  console.warn(`${path} ${action} (OpenAI request failed).`);
}

async function interactiveLesson(topic, age, language, avoid, dependencies) {
  if (!["4-6", "7-9", "10-12"].includes(age)) {
    throw new ApiError(400, "A valid age group is required.");
  }
  try {
    const content = await askOpenAI(
      [
        {
          role: "system",
          content: "You create accurate, age-appropriate educational activities for children. Check facts carefully, use only facts you are confident about, and avoid common misconceptions. Avoid inappropriate or dangerous content, never request personal information, and suggest consulting a trusted adult when appropriate. Return valid JSON only.",
        },
        {
          role: "user",
          content: `Create a guided lesson about ${topic} for children ages ${age}, entirely in ${language}.
Return ONLY a JSON object with a "steps" array of exactly four objects.
Each step must contain "text", "question", "options", "answer", and "hint".
Choose one specific subtopic within ${topic} and build on it across all four steps; do not switch to unrelated subjects or subtopics.
Teach one small idea per step. Each step's text must explicitly state or demonstrate the correct answer to its own question. The child must not need facts or calculations missing from that step.
Give exactly four distinct, short answer options; "answer" must exactly match one option. The hint should help without giving the answer.
Use concrete examples and very simple words for ages 4-6; use age-appropriate detail and challenges for older children.
${avoid.length ? `The child already practiced these questions, so write new ones on the same subject that do not repeat or closely reword them: ${JSON.stringify(avoid)}.\n` : ""}Before responding, check that each question matches its step, each stated answer is correct, and every example belongs to ${topic}. Keep activities safe and encouraging.`,
        },
      ],
      dependencies
    );
    const parsed = parseJsonContent(content);
    if (!isInteractiveLesson(parsed?.steps)) throw new Error("InvalidInteractiveLessonResponse");
    return { statusCode: 200, body: { steps: parsed.steps } };
  } catch (error) {
    logFallback("/api/lesson", error, "unavailable");
    return { statusCode: 503, body: { error: "Interactive lesson unavailable. Please try again." } };
  }
}

async function lesson(body, dependencies) {
  const topic = getText(body, "topic", "this topic");
  const age = body.age ?? 8;
  const language = getText(body, "language", "English");
  const mode = body.mode ?? "auto";

  if (mode === "interactive") {
    const avoid = Array.isArray(body.avoid)
      ? body.avoid.filter((q) => typeof q === "string").map((q) => q.slice(0, 200)).slice(0, 24)
      : [];
    return interactiveLesson(topic, age, language, avoid, dependencies);
  }

  if (mode === "static") {
    return { statusCode: 200, body: { steps: staticSteps(topic) } };
  }

  try {
    const content = await askOpenAI(
      [
        {
          role: "system",
          content: "You create age-appropriate educational lessons for children. Avoid inappropriate or dangerous content, never request personal information, and suggest consulting a trusted adult when appropriate. Format lessons exactly as instructed.",
        },
        {
          role: "user",
          content: `Create EXACTLY 4 short lesson steps about: ${topic}
Age: ${age}
Language: ${language}

Return 4 sentences separated by ||
Do not include labels, numbering, markdown, or explanations.`,
        },
      ],
      dependencies
    );
    const parsed = parseJsonContent(content);
    const steps = Array.isArray(parsed)
      ? parsed
      : content.split("||").map((step) => step.trim()).filter(Boolean);
    if (
      steps.length === 4 &&
      steps.every((step) => typeof step === "string" && step.trim())
    ) {
      return { statusCode: 200, body: { steps } };
    }
    throw new Error("InvalidLessonResponse");
  } catch (error) {
    logFallback("/api/lesson", error);
    return {
      statusCode: 200,
      body: {
        steps:
          mode === "auto"
            ? staticSteps(topic)
            : ["Lesson unavailable right now."],
      },
    };
  }
}

function fallbackQuestions(topic) {
  return [
    {
      q: `What is interesting about ${topic}?`,
      a: "It's worth learning about",
      options: ["It's worth learning about", "Nothing special", "I don't know", "Not sure"],
    },
  ];
}

async function generateQuestions(body, dependencies) {
  const topic = getText(body, "topic", body.subject || "");
  const age = body.age ?? "8-10";
  const level = getText(body, "level", "level1");
  const language = getText(body, "language", "English");
  try {
    const content = await askOpenAI(
      [
        {
          role: "system",
          content:
            "Generate educational quiz questions in valid JSON format only. No markdown, no explanation.",
        },
        {
          role: "user",
          content: `Generate 5 kid-friendly multiple-choice quiz questions.
Topic: ${topic}
Age group: ${age}
Difficulty: ${level}
Language: ${language}

Return ONLY a valid JSON array. Each item must have "q", "a", and exactly four "options"; the correct answer must be an option.`,
        },
      ],
      dependencies
    );
    const questions = parseJsonContent(content);
    if (
      Array.isArray(questions) &&
      questions.length > 0 &&
      questions.every(
        (question) =>
          question &&
          typeof question.q === "string" &&
          typeof question.a === "string" &&
          Array.isArray(question.options) &&
          question.options.length === 4 &&
          question.options.includes(question.a)
      )
    ) {
      return { statusCode: 200, body: { questions } };
    }
    throw new Error("InvalidQuestionResponse");
  } catch (error) {
    logFallback("/api/generate-question", error);
    return { statusCode: 200, body: { questions: fallbackQuestions(topic) } };
  }
}

async function explain(body, dependencies) {
  const question = getText(body, "question", "");
  const answer = getText(body, "answer", "");
  const language = getText(body, "language", "English");
  const fallback = `The correct answer is "${answer}". This is an important fact to remember.`;
  try {
    const explanation = await askOpenAI(
      [
        {
          role: "system",
          content: `You are a friendly teacher explaining quiz answers to children. Keep explanations simple, clear, and encouraging. Use language: ${language}`,
        },
        {
          role: "user",
          content: `Question: ${question}\nCorrect Answer: ${answer}\n\nExplain why this is the correct answer in 2-3 simple sentences for kids.`,
        },
      ],
      dependencies
    );
    return { statusCode: 200, body: { explanation } };
  } catch (error) {
    logFallback("/api/explain", error);
    return { statusCode: 200, body: { explanation: fallback } };
  }
}

async function translate(body, dependencies) {
  const text = getText(body, "text", "");
  const targetLang = getText(body, "targetLang", "");
  if (targetLang === "en" || targetLang === "English") {
    return { statusCode: 200, body: { translation: text, translated: text } };
  }
  try {
    const translation = await askOpenAI(
      [
        {
          role: "system",
          content: `Translate content to ${targetLang}. Preserve JSON structure if present. Translate values only, not keys.`,
        },
        { role: "user", content: text },
      ],
      dependencies
    );
    return {
      statusCode: 200,
      body: { translation, translated: translation },
    };
  } catch (error) {
    logFallback("/api/translate", error);
    return { statusCode: 200, body: { translation: text, translated: text } };
  }
}
async function chat(body, dependencies) {
  const message = getText(body, "message", "");
  const language = getText(body, "language", "English");

  const history = Array.isArray(body.history)
    ? body.history
        .slice(-10)
        .filter(item =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        )
        .map(item => ({
          role: item.role,
          content: item.content.slice(0, 2000)
        }))
    : [];

  const reply = await askOpenAI(
    [
      {
        role: "system",
        content: `You are Smart Kids AI Tutor, a friendly educational assistant for children ages 5 to 14.
        Explain concepts clearly using age-appropriate language.
        Respond in ${language}.
        Encourage learning and critical thinking.
        Avoid inappropriate or dangerous content.
        Never request personal information.
        Encourage children to consult a trusted adult when appropriate.`
      },
      ...history,
      {
        role: "user",
        content: message
      }
    ],
    dependencies
  );

  return {
    statusCode: 200,
    body: { reply }
  };
}
const endpointHandlers = {
  "/api/lesson": lesson,
  "/api/generate-question": generateQuestions,
  "/api/explain": explain,
  "/api/translate": translate,
  "/api/chat": chat,
};

export async function handleApiRequest(
  path,
  method,
  body,
  { env = process.env, fetchImpl = globalThis.fetch } = {}
) {
  const pathname = new URL(path, "http://localhost").pathname;
  if (method === "GET" && pathname === "/api/health") {
    return { statusCode: 200, body: "Smart Kids Quiz API is running 🚀" };
  }
  if (method === "GET" && pathname === "/api/chatgptService") {
    return { statusCode: 200, body: { status: "AI READY 🚀" } };
  }

  const handler = endpointHandlers[pathname];
  if (!handler) {
    return { statusCode: 404, body: { error: "API endpoint not found." } };
  }
  if (method !== "POST") {
    return { statusCode: 405, body: { error: "Method not allowed." } };
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { statusCode: 400, body: { error: "A JSON object is required." } };
  }

  try {
    return await handler(body, { env, fetchImpl });
  } catch (error) {
    const statusCode = error instanceof ApiError ? error.statusCode : 500;
    return {
      statusCode,
      body: { error: error instanceof ApiError ? error.message : "API request failed." },
    };
  }
}
