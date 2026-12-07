import React, { useState } from "react";

export default function AIChat({ language = "English" }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event) {
    event.preventDefault();

    const question = message.trim();

    if (!question || loading) return;

    const history = messages.slice(-10);

    setMessages((prev) => [
      ...prev,
      { role: "user", content: question }
    ]);

    setMessage("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: question,
          history,
          language
        })
      });

      if (!response.ok) {
        throw new Error("Chat request failed");
      }

      const data = await response.json();

      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("Invalid AI response");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply
        }
      ]);
    } catch (err) {
      setError(
        "Unable to connect to the AI tutor. Please try again."
      );
      setMessages(history);
      setMessage(question);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      style={{
        background: "#f0f7ff",
        border: "1px solid #c7d2fe",
        borderRadius: "16px",
        padding: "20px",
        margin: "24px 0",
        color: "#1e293b"
      }}
    >
      <h2>🤖 Smart Kids AI Tutor</h2>

      <p>
        Ask me questions about mathematics, science,
        English, history, geography, and more!
      </p>

      <small>
        Do not share your name, address, school,
        phone number, or other personal information.
        AI can make mistakes.
      </small>

      <div
        role="log"
        aria-live="polite"
        style={{
          minHeight: "150px",
          maxHeight: "400px",
          overflowY: "auto",
          background: "#ffffff",
          padding: "15px",
          borderRadius: "12px",
          margin: "15px 0"
        }}
      >
        {messages.length === 0 && (
          <p>
            👋 Hello! What would you like to learn today?
          </p>
        )}

        {messages.map((item, index) => (
          <div
            key={index}
            style={{
              background:
                item.role === "user"
                  ? "#dbeafe"
                  : "#e8f5e9",
              padding: "12px",
              marginBottom: "10px",
              borderRadius: "10px",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere"
            }}
          >
            <strong>
              {item.role === "user"
                ? "You"
                : "🤖 AI Tutor"}
            </strong>

            <div>{item.content}</div>
          </div>
        ))}

        {loading && <p>AI Tutor is thinking...</p>}

        {error && (
          <p role="alert" style={{ color: "#b91c1c" }}>
            {error}
          </p>
        )}
      </div>

      <form
        onSubmit={sendMessage}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px"
        }}
      >
        <input
          type="text"
          aria-label="Ask the AI tutor"
          placeholder="Ask me a question..."
          value={message}
          maxLength={1000}
          disabled={loading}
          onChange={(e) => setMessage(e.target.value)}
          style={{
            flex: "1 1 180px",
            padding: "12px",
            border: "1px solid #94a3b8",
            borderRadius: "10px",
            fontSize: "16px",
            minWidth: 0
          }}
        />

        <button
          type="submit"
          disabled={loading || !message.trim()}
          style={{
            background: "#2563eb",
            color: "#ffffff",
            padding: "12px 20px",
            border: "none",
            borderRadius: "10px",
            cursor: "pointer"
          }}
        >
          {loading ? "Thinking..." : "Send"}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setMessages([]);
            setMessage("");
            setError("");
          }}
        >
          Clear Chat
        </button>
      </form>
    </section>
  );
}
