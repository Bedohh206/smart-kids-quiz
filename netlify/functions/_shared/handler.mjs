import { handleApiRequest } from "../../../server/apiHandlers.js";

export function createFunctionHandler(path) {
  return async function handler(event) {
    let body = {};
    if (event.body) {
      const source = event.isBase64Encoded
        ? Buffer.from(event.body, "base64").toString("utf8")
        : event.body;
      try {
        body = JSON.parse(source);
      } catch {
        return jsonResponse(400, { error: "Request body must be valid JSON." });
      }
    }

    const method = event.httpMethod || event.requestContext?.http?.method;
    const result = await handleApiRequest(path, method, body);
    return jsonResponse(result.statusCode, result.body);
  };
}

function jsonResponse(statusCode, body) {
  const isText = typeof body === "string";
  return {
    statusCode,
    headers: {
      "Content-Type": isText
        ? "text/plain; charset=utf-8"
        : "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
    body: isText ? body : JSON.stringify(body),
  };
}
