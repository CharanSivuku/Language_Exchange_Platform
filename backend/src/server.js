import "./polyfill.js";

import express from "express";
import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import fs from "fs";
import https from "https";

import authRoutes from "./routes/auth.route.js";
import userRoutes from "./routes/user.route.js";
import chatRoutes from "./routes/chat.route.js";

import http from "http";
import { Server } from "socket.io";
import { connectDB } from "./lib/db.js";
import { setupMatchmaking } from "./lib/matchmaking.js";

const app = express();
const PORT = process.env.PORT || 5001;

const __dirname = path.resolve();

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, same-origin)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV === "production"
      ) {
        return callback(null, true);
      }
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true, // allow frontend to send cookies
  })
);

app.use(express.json());
app.use(cookieParser());

// Lightweight health check endpoint for monitoring & keep-alive pings
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Verba API is healthy and active",
    timestamp: Date.now(),
    uptime: Math.floor(process.uptime()),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chat", chatRoutes);

// Dynamically resolve frontend/dist whether started from repo root or backend folder
const frontendDistPath = fs.existsSync(path.join(__dirname, "frontend/dist"))
  ? path.join(__dirname, "frontend/dist")
  : path.join(__dirname, "../frontend/dist");

if (process.env.NODE_ENV === "production") {
  app.use(express.static(frontendDistPath));

  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

// Create HTTP server & attach Socket.io
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      callback(null, true);
    },
    credentials: true,
  },
});

setupMatchmaking(io);

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  connectDB();

  // Keep-alive auto-ping to keep Render instance awake 24/7 (pings every 13 minutes)
  const RENDER_EXTERNAL_URL =
    process.env.RENDER_EXTERNAL_URL || "https://verba-eeyc.onrender.com";

  if (process.env.NODE_ENV === "production") {
    console.log(`[Keep-Alive] Initialized 24/7 self-pinging for: ${RENDER_EXTERNAL_URL}/api/health`);
    setInterval(() => {
      try {
        https
          .get(`${RENDER_EXTERNAL_URL}/api/health`, (res) => {
            console.log(`[Keep-Alive 24/7] Pinged health endpoint: HTTP ${res.statusCode}`);
          })
          .on("error", (err) => {
            console.log("[Keep-Alive 24/7] Ping warning:", err.message);
          });
      } catch (e) {
        console.log("[Keep-Alive 24/7] Ping error:", e.message);
      }
    }, 13 * 60 * 1000); // Ping every 13 minutes (Render sleeps after 15 minutes)
  }
});
