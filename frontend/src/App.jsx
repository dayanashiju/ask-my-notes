
import { useState, useRef, useEffect } from "react";
import Voice from "./Voice";
import "./App.css";

const API = "http://localhost:8000";

// Display PDF sources
function showSources(sources) {
  if (!sources || !sources.length) return "";

  return [
    ...new Set(
      sources
        .filter(Boolean)
        .map((s) => {
          const filename = s.source || s.filename || "PDF";
          const page = s.page != null ? ` p.${s.page}` : "";
          return `${filename}${page}`;
        })
    ),
  ].join(" · ");
}

function App() {
  // Application states
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [agentMode, setAgentMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  // Automatically scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Add message
  function addMessage(message) {
    setMessages((previous) => [...previous, message]);
  }

  // Start a new chat
  function newChat() {
    if (loading) return;

    setMessages([]);
    setQuestion("");
  }

  // Handle suggested questions
  function selectSuggestion(text) {
    setQuestion(text);
  }

  // Safe API response handling
  async function getResponse(res) {
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(
        data.detail || data.message || `Server error: ${res.status}`
      );
    }

    return data;
  }

  // =========================================
  // PDF UPLOAD
  // =========================================

  async function uploadPdf(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      addMessage({
        role: "bot",
        text: "Please select a valid PDF file.",
      });

      e.target.value = "";
      return;
    }

    const form = new FormData();
    form.append("file", file);

    setLoading(true);

    addMessage({
      role: "user",
      text: `📄 Uploading: ${file.name}`,
    });

    try {
      // IMPORTANT: PDF upload endpoint is /upload
      const res = await fetch(`${API}/upload`, {
        method: "POST",
        body: form,
      });

      const data = await getResponse(res);

      addMessage({
        role: "bot",
        text:
          `✅ ${data.message}\n\n` +
          `File: ${data.filename}\n` +
          `Pieces added: ${data.pieces_added}\n` +
          `Total pieces: ${data.total_pieces}`,
      });
    } catch (error) {
      console.error("PDF Upload Error:", error);

      addMessage({
        role: "bot",
        text: `❌ Upload failed: ${error.message}`,
      });
    } finally {
      setLoading(false);

      if (e.target) {
        e.target.value = "";
      }
    }
  }

  // =========================================
  // ASK QUESTION
  // =========================================

  async function askQuestion() {
    if (!question.trim() || loading) return;

    const myQuestion = question.trim();

    addMessage({
      role: "user",
      text: myQuestion,
    });

    setQuestion("");
    setLoading(true);

    try {
      // Normal mode = /ask
      // Agent mode = /agent
      const endpoint = agentMode ? "agent" : "ask";

      const res = await fetch(`${API}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: myQuestion,
        }),
      });

      const data = await getResponse(res);

      addMessage({
        role: "bot",
        text: data.answer || "No answer received.",
        sources: data.sources || [],
        steps: data.steps || [],
      });
    } catch (error) {
      console.error("Question Error:", error);

      addMessage({
        role: "bot",
        text: `❌ ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  }

  // =========================================
  // FRONTEND UI
  // =========================================

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className={`sidebar ${sidebarOpen ? "" : "closed"}`}>

        <div className="sidebar-brand">
          <div className="brand-icon">📚</div>

          {sidebarOpen && <span>Ask My Notes</span>}

          <button
            className="icon-button sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Toggle sidebar"
          >
            ☰
          </button>
        </div>

        <button className="new-chat" onClick={newChat}>
          <span>＋</span>
          {sidebarOpen && "New Chat"}
        </button>

        {sidebarOpen && (
          <>
            <div className="sidebar-heading">WORKSPACE</div>

            <div className="sidebar-item active">
              <span>💬</span>
              Notes Assistant
            </div>

            <div className="sidebar-item">
              <span>📄</span>
              PDF Study
            </div>

            <div className="sidebar-item">
              <span>🤖</span>
              AI Agent
            </div>
          </>
        )}

        <div className="sidebar-footer">
          <div className="profile-avatar">D</div>

          {sidebarOpen && (
            <div>
              <strong>Study Workspace</strong>
              <small>AI Learning Assistant</small>
            </div>
          )}
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main">

        {/* HEADER */}

        <header className="topbar">

          <div className="topbar-left">

            <div className="mobile-brand">
              📚 Ask My Notes
            </div>

            <div className="online-status">
              <span className="status-dot"></span>
              AI Assistant Online
            </div>

          </div>

          <label className="agent-toggle">

            <span>🤖 Agent Mode</span>

            <input
              type="checkbox"
              checked={agentMode}
              onChange={(e) => setAgentMode(e.target.checked)}
              disabled={loading}
            />

            <span className="toggle-slider"></span>

          </label>

        </header>

        {/* CHAT AREA */}

        <section className="chat-area">

          {/* WELCOME SCREEN */}

          {messages.length === 0 && (

            <div className="welcome">

              <div className="welcome-icon">
                📚
              </div>

              <div className="welcome-label">
                YOUR PERSONAL AI STUDY ASSISTANT
              </div>

              <h1>
                Learn smarter with{" "}
                <span>your notes.</span>
              </h1>

              <p className="welcome-description">
                Upload your PDF notes, ask questions, understand
                difficult topics and learn with your personal
                AI-powered Study Buddy.
              </p>

              <div className="suggestion-grid">

                <button
                  className="suggestion-card"
                  onClick={() =>
                    selectSuggestion(
                      "Summarize the important topics in my notes."
                    )
                  }
                >
                  <span className="suggestion-icon">📖</span>
                  <strong>Summarize my notes</strong>
                  <span className="suggestion-arrow">↗</span>
                </button>

                <button
                  className="suggestion-card"
                  onClick={() =>
                    selectSuggestion(
                      "Explain the difficult topics in simple words."
                    )
                  }
                >
                  <span className="suggestion-icon">💡</span>
                  <strong>Explain a topic</strong>
                  <span className="suggestion-arrow">↗</span>
                </button>

                <button
                  className="suggestion-card"
                  onClick={() =>
                    selectSuggestion(
                      "Generate important exam questions from my notes."
                    )
                  }
                >
                  <span className="suggestion-icon">✍️</span>
                  <strong>Generate exam questions</strong>
                  <span className="suggestion-arrow">↗</span>
                </button>

                <button
                  className="suggestion-card"
                  onClick={() =>
                    selectSuggestion(
                      "Give me a short revision of my notes."
                    )
                  }
                >
                  <span className="suggestion-icon">🎯</span>
                  <strong>Quick revision</strong>
                  <span className="suggestion-arrow">↗</span>
                </button>

              </div>

              <p className="welcome-note">
                Upload a PDF to get started with your learning journey.
              </p>

            </div>
          )}

          {/* CHAT MESSAGES */}

          {messages.length > 0 && (

            <div className="messages-container">

              {messages.map((m, i) => (

                <div
                  key={i}
                  className={`message-row ${m.role}`}
                >

                  <div className="message-avatar">
                    {m.role === "user" ? "D" : "✦"}
                  </div>

                  <div className="message-content">

                    <div className="message-name">
                      {m.role === "user" ? "You" : "Study Buddy"}
                    </div>

                    <div className="message-bubble">
                      {m.text}
                    </div>

                    {/* PDF SOURCES */}

                    {m.sources?.length > 0 && (

                      <div className="source-card">
                        📄 Sources
                        <p>{showSources(m.sources)}</p>
                      </div>

                    )}

                    {/* AGENT STEPS */}

                    {m.steps?.length > 0 && (

                      <div className="steps-card">
                        🛠 Agent execution
                        <p>{m.steps.join(" → ")}</p>
                      </div>

                    )}

                  </div>

                </div>

              ))}

              {/* LOADING */}

              {loading && (

                <div className="message-row bot">

                  <div className="message-avatar">
                    ✦
                  </div>

                  <div className="message-content">

                    <div className="message-name">
                      Study Buddy
                    </div>

                    <div className="message-bubble typing">

                      <span></span>
                      <span></span>
                      <span></span>

                      <small>
                        {agentMode
                          ? "Agent is thinking..."
                          : "Thinking..."}
                      </small>

                    </div>

                  </div>

                </div>

              )}

              <div ref={chatEndRef}></div>

            </div>

          )}

        </section>

        {/* COMPOSER */}

        <footer className="composer-area">

          <div className="composer">

            {/* PDF UPLOAD BUTTON */}

            <button
              className="attach-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              title="Upload PDF"
              type="button"
            >
              📎
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              hidden
              onChange={uploadPdf}
              disabled={loading}
            />

            {/* QUESTION INPUT */}

            <input
              className="message-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  askQuestion();
                }
              }}
              placeholder="Ask anything about your notes..."
              disabled={loading}
            />

            {/* SEND BUTTON */}

            <button
              className="send-button"
              onClick={askQuestion}
              disabled={loading || !question.trim()}
              title="Send message"
              type="button"
            >
              ➤
            </button>

          </div>

          {/* FOOTER CAPTION */}

          <div className="composer-caption">

            <span>
              {agentMode
                ? "🤖 AI Agent Mode Active"
                : "📚 Notes Assistant Mode"}
            </span>

            <span>
              Powered by Groq AI
            </span>

          </div>

          {/* VOICE ASSISTANT */}

          <Voice />

        </footer>

      </main>

    </div>
  );
}

export default App;
