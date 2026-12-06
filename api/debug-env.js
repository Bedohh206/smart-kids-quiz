export default function handler(req, res) {
  const raw = process.env.OPENAI_API_KEY || "";
  const hasKey = !!raw;
  res.status(200).json({ hasKey });
}
