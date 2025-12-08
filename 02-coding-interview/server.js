import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { v4 as uuidv4 } from "uuid";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin:
      process.env.NODE_ENV === "production" ? false : "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

// Serve static files in production
if (process.env.NODE_ENV === "production") {
  app.use(express.static(join(__dirname, "client/dist")));
}

// Store active sessions in memory
const sessions = new Map();

// Create a new session
app.post("/api/sessions", (req, res) => {
  const sessionId = uuidv4();
  sessions.set(sessionId, {
    id: sessionId,
    code: "",
    language: "javascript",
    createdAt: new Date(),
    participants: [],
  });
  res.json({ sessionId });
});

// Get session info
app.get("/api/sessions/:sessionId", (req, res) => {
  const { sessionId } = req.params;
  const session = sessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: "Session not found" });
  }

  res.json(session);
});

// Socket.IO connection handling
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-session", (sessionId) => {
    const session = sessions.get(sessionId);

    if (!session) {
      socket.emit("error", { message: "Session not found" });
      return;
    }

    socket.join(sessionId);
    session.participants.push(socket.id);

    // Send current session state to the new user
    socket.emit("session-state", {
      code: session.code,
      language: session.language,
    });

    // Notify others about new participant
    socket.to(sessionId).emit("user-joined", {
      userId: socket.id,
      participantCount: session.participants.length,
    });

    console.log(`User ${socket.id} joined session ${sessionId}`);
  });

  socket.on("code-change", ({ sessionId, code }) => {
    const session = sessions.get(sessionId);

    if (session) {
      session.code = code;
      // Broadcast to all other users in the session
      socket.to(sessionId).emit("code-update", { code });
    }
  });

  socket.on("language-change", ({ sessionId, language }) => {
    const session = sessions.get(sessionId);

    if (session) {
      session.language = language;
      // Broadcast to all users in the session
      io.to(sessionId).emit("language-update", { language });
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);

    // Remove user from all sessions
    sessions.forEach((session, sessionId) => {
      const index = session.participants.indexOf(socket.id);
      if (index > -1) {
        session.participants.splice(index, 1);
        socket.to(sessionId).emit("user-left", {
          userId: socket.id,
          participantCount: session.participants.length,
        });
      }
    });
  });
});

// Serve index.html for all other routes in production (SPA support)
if (process.env.NODE_ENV === "production") {
  app.get("*", (req, res) => {
    res.sendFile(join(__dirname, "client/dist/index.html"));
  });
}

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
