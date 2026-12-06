import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { handleApiRequest } from "./apiHandlers.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.send("Smart Kids Quiz API is running.");
});

app.all("/api/:endpoint", async (req, res) => {
  const result = await handleApiRequest(req.path, req.method, req.body);
  if (typeof result.body === "string") {
    return res.status(result.statusCode).type("text/plain").send(result.body);
  }
  res.status(result.statusCode).json(result.body);
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  return next(error);
});

export function startServer() {
  const port = Number(process.env.PORT) || 5000;
  return app.listen(port, () => {
    console.log(`Smart Kids Quiz API listening on port ${port}.`);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer();
}

export default app;
