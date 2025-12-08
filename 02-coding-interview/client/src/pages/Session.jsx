import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "react-router-dom";
import { io } from "socket.io-client";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";

const socket = io("http://localhost:3000");

function Session() {
  const { sessionId } = useParams();
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [participantCount, setParticipantCount] = useState(1);
  const [connected, setConnected] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const pyodideRef = useRef(null);

  useEffect(() => {
    setShareUrl(window.location.href);

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join-session", sessionId);
    });

    socket.on("session-state", ({ code, language }) => {
      setCode(code);
      setLanguage(language);
    });

    socket.on("code-update", ({ code }) => {
      setCode(code);
    });

    socket.on("language-update", ({ language }) => {
      setLanguage(language);
    });

    socket.on("user-joined", ({ participantCount }) => {
      setParticipantCount(participantCount);
    });

    socket.on("user-left", ({ participantCount }) => {
      setParticipantCount(participantCount);
    });

    return () => {
      socket.off("connect");
      socket.off("session-state");
      socket.off("code-update");
      socket.off("language-update");
      socket.off("user-joined");
      socket.off("user-left");
    };
  }, [sessionId]);

  const loadPyodide = async () => {
    if (!pyodideRef.current) {
      setOutput("Loading Python environment...\n");
      try {
        // Load Pyodide from CDN if not already loaded
        if (!window.loadPyodide) {
          const script = document.createElement("script");
          script.src =
            "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js";

          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        // loadPyodide is now available globally
        pyodideRef.current = await window.loadPyodide({
          indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/",
        });
        setOutput("Python environment loaded successfully!\n");
      } catch (error) {
        setOutput(`Error loading Python: ${error.message}\n`);
        throw error;
      }
    }
    return pyodideRef.current;
  };

  const runCode = async () => {
    setIsRunning(true);
    setOutput("");

    try {
      if (language === "javascript") {
        const logs = [];
        const originalLog = console.log;
        const originalPrint = window.print;

        console.log = (...args) => {
          logs.push(args.join(" "));
        };

        // Override print to prevent browser print dialog
        window.print = (...args) => {
          logs.push(args.join(" "));
        };

        try {
          const result = eval(code);
          if (result !== undefined) {
            logs.push(String(result));
          }
        } catch (error) {
          logs.push(`Error: ${error.message}`);
        } finally {
          console.log = originalLog;
          window.print = originalPrint;
        }

        setOutput(logs.join("\n"));
      } else if (language === "python") {
        const pyodide = await loadPyodide();

        if (!pyodide) {
          setOutput("Error: Failed to load Python environment");
          return;
        }

        try {
          // Redirect stdout to capture print statements
          const captureCode = `
import sys
from io import StringIO
_captured_output = StringIO()
sys.stdout = _captured_output
`;
          await pyodide.runPythonAsync(captureCode);

          // Run user code
          await pyodide.runPythonAsync(code);

          // Get the captured output
          const output = await pyodide.runPythonAsync("_captured_output.getvalue()");

          // Reset stdout
          await pyodide.runPythonAsync("sys.stdout = sys.__stdout__");

          setOutput(output);
        } catch (error) {
          setOutput(`Error: ${error.message}`);
          // Reset stdout even on error
          try {
            await pyodide.runPythonAsync("sys.stdout = sys.__stdout__");
          } catch (e) {
            // Ignore errors during cleanup
          }
        }
      }
    } catch (error) {
      setOutput(`Execution Error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleCodeChange = useCallback(
    (value) => {
      setCode(value);
      socket.emit("code-change", { sessionId, code: value });
    },
    [sessionId],
  );

  const handleLanguageChange = (e) => {
    const newLanguage = e.target.value;
    setLanguage(newLanguage);
    socket.emit("language-change", { sessionId, language: newLanguage });
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl);
    alert("Link copied to clipboard!");
  };

  const getLanguageExtension = () => {
    switch (language) {
      case "python":
        return [python()];
      case "javascript":
      default:
        return [javascript()];
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        backgroundColor: "#1e1e1e",
      }}
    >
      <div
        style={{
          padding: "1rem",
          backgroundColor: "#2d2d30",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #3e3e42",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <h2 style={{ margin: 0, color: "#ffffff" }}>Coding Interview</h2>
          <span
            style={{
              padding: "0.25rem 0.75rem",
              backgroundColor: connected ? "#28a745" : "#dc3545",
              borderRadius: "12px",
              fontSize: "0.8rem",
              color: "white",
            }}
          >
            {connected ? "● Connected" : "● Disconnected"}
          </span>
          <span style={{ color: "#a0a0a0", fontSize: "0.9rem" }}>
            {participantCount} participant{participantCount !== 1 ? "s" : ""}
          </span>
        </div>

        <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <select
            value={language}
            onChange={handleLanguageChange}
            style={{
              padding: "0.5rem",
              backgroundColor: "#3e3e42",
              color: "#ffffff",
              border: "1px solid #555",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
          </select>

          <button
            onClick={runCode}
            disabled={isRunning}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: isRunning ? "#555" : "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: isRunning ? "not-allowed" : "pointer",
            }}
          >
            {isRunning ? "Running..." : "Run Code"}
          </button>

          <button
            onClick={copyToClipboard}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: "#007acc",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Copy Share Link
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flex: 1,
          overflow: "hidden",
        }}
      >
        <div style={{ flex: 1, overflow: "auto" }}>
          <CodeMirror
            value={code}
            height="100%"
            theme="dark"
            extensions={getLanguageExtension()}
            onChange={handleCodeChange}
            style={{ height: "100%" }}
          />
        </div>

        <div
          style={{
            width: "400px",
            backgroundColor: "#1e1e1e",
            borderLeft: "1px solid #3e3e42",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "#2d2d30",
              borderBottom: "1px solid #3e3e42",
              color: "#ffffff",
              fontWeight: "bold",
            }}
          >
            Output
          </div>
          <div
            style={{
              flex: 1,
              padding: "1rem",
              overflow: "auto",
              fontFamily: "monospace",
              fontSize: "0.9rem",
              color: "#d4d4d4",
              whiteSpace: "pre-wrap",
            }}
          >
            {output || 'Click "Run Code" to see output...'}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Session;
