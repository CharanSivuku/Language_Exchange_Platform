import "./polyfill.js";
import "dotenv/config";

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import fs from "fs";
import http from "http";
import https from "https";
import { Server } from "socket.io";

import authRoutes from "./routes/auth.route.js";
import userRoutes from "./routes/user.route.js";
import chatRoutes from "./routes/chat.route.js";
import { connectDB } from "./lib/db.js";
import { setupSocket } from "./lib/socket.js";

const app = express();
const PORT = process.env.PORT || 5001;
const isProduction = process.env.NODE_ENV === "production";

// In production the frontend is served by this same server, so CORS is only needed in development.
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", uptime: Math.floor(process.uptime()) });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chat", chatRoutes);

if (isProduction) {
  // Works whether the server is started from the repo root or from /backend.
  const root = path.resolve();
  const distPath = fs.existsSync(path.join(root, "frontend/dist"))
    ? path.join(root, "frontend/dist")
    : path.join(root, "../frontend/dist");

  app.use(express.static(distPath));
  app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
}

const server = http.createServer(app);
setupSocket(new Server(server, { cors: corsOptions }));

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  connectDB();

  // Render's free tier sleeps after 15 minutes without traffic; ping ourselves to stay awake.
  const externalUrl = process.env.RENDER_EXTERNAL_URL;
  if (isProduction && externalUrl) {
    setInterval(() => {
      https.get(`${externalUrl}/api/health`).on("error", (err) => {
        console.error("Keep-alive ping failed:", err.message);
      });
    }, 13 * 60 * 1000);
  }
});
