import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

/* ----------------------------------------
   HELPER: OpenAI Call
---------------------------------------- */
async function callOpenAI(prompt) {
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4
      })
    });

    const data = await res.json();
    return data?.choices?.[0]?.message?.content || null;
  } catch (err) {
    console.error("OpenAI error:", err);
    return null;
  }
}

/* ----------------------------------------
   1️⃣ LESSON MODE
---------------------------------------- */
app.post("/api/lesson", async (req, res) => {
  const { topic, age, language = "English" } = req.body;

  const prompt = `
Create a kid-friendly lesson.

Topic: ${topic}
Age: ${age}
Language: ${language}

Rules:
- EXACTLY 5 short steps
- Each step 1 sentence
- Return ONLY JSON array of strings
`;

  const text = await callOpenAI(prompt);

  try {
    res.json({ steps: JSON.parse(text) });
  } catch {
    res.json({ steps: ["Lesson unavailable right now."] });
  }
});

/* ----------------------------------------
   2️⃣ AI QUESTION GENERATOR
---------------------------------------- */
app.post("/api/generate-question", async (req, res) => {
  const { subject, level, age } = req.body;

  const prompt = `
Generate 5 multiple-choice questions.

Subject: ${subject}
Level: ${level}
Age: ${age}

Return ONLY JSON array.
Each item:
{
  "q": "",
  "a": "",
  "options": ["A","B","C","D"]
}
`;

  const text = await callOpenAI(prompt);

  try {
    res.json({ questions: JSON.parse(text) });
  } catch {
    res.json({ questions: [] });
  }
});

/* ----------------------------------------
   3️⃣ EXPLAIN ANSWER
---------------------------------------- */
app.post("/api/explain", async (req, res) => {
  const { question, answer, language } = req.body;

  const prompt = `
Explain to a child.

Question: ${question}
Answer: ${answer}
Language: ${language}

2–3 sentences.
`;

  const explanation = await callOpenAI(prompt);
  res.json({ explanation });
});

/* ----------------------------------------
   4️⃣ TRANSLATE
---------------------------------------- */
app.post("/api/translate", async (req, res) => {
  const { text, targetLang } = req.body;

  const prompt = `
Translate this JSON to ${targetLang}.
Keep keys same.
Return ONLY JSON.

${text}
`;

  const translated = await callOpenAI(prompt);
  res.json({ translated });
});

/* ----------------------------------------
   HEALTH CHECK
---------------------------------------- */
app.get("/", (_, res) => {
  res.send("Smart Kids Quiz AI server running 🚀");
});

const PORT = 5000;
app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
