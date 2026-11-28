import User from "../models/User.js";
import { PUBLIC_USER_FIELDS, readCookie, verifyToken } from "./auth.js";

let io = null;

// userId -> Set of socket ids (a user can have several tabs open)
const userSockets = new Map();

// A page reload briefly drops the socket, so wait a little before telling others a user went offline.
const OFFLINE_GRACE_MS = 3000;
const offlineTimers = new Map();

export function notifyUser(userId, event, payload) {
  const sockets = io && userSockets.get(userId.toString());
  if (!sockets) return;
  for (const socketId of sockets) io.to(socketId).emit(event, payload);
}

/* ---------------- Matchmaking ---------------- */

const waitingQueue = []; // { socketId, user, practiceLanguage }
const socketToRoom = new Map(); // socketId -> roomId

const lower = (s) => (s || "").toLowerCase();

/**
 * Higher score = better pair.
 *  100: each is a native speaker of what the other wants to practice
 *   60: one of them is a native speaker of what the other wants
 *   40: both practicing the same language
 *   10: anything else (better than waiting forever)
 */
function matchScore(a, b) {
  const aWants = a.practiceLanguage === "any" ? lower(a.user.learningLanguage) : a.practiceLanguage;
  const bWants = b.practiceLanguage === "any" ? lower(b.user.learningLanguage) : b.practiceLanguage;
  const aNative = lower(a.user.nativeLanguage);
  const bNative = lower(b.user.nativeLanguage);

  if (aWants === bNative && bWants === aNative) return 100;
  if (aWants === bNative || bWants === aNative) return 60;
  if (aWants === bWants) return 40;
  return 10;
}

function removeFromQueue(socketId) {
  const index = waitingQueue.findIndex((entry) => entry.socketId === socketId);
  if (index !== -1) waitingQueue.splice(index, 1);
}

function leaveRoom(socket) {
  const roomId = socketToRoom.get(socket.id);
  if (!roomId) return;
  socket.to(roomId).emit("match:partner_left");
  socket.leave(roomId);
  socketToRoom.delete(socket.id);
}

async function findMatch(socket, practiceLanguage) {
  leaveRoom(socket);
  removeFromQueue(socket.id);

  // Read the latest profile from the DB instead of trusting the client.
  const user = await User.findById(socket.userId).select(PUBLIC_USER_FIELDS).lean();
  if (!user) return;

  const me = { socketId: socket.id, user, practiceLanguage: lower(practiceLanguage) || "any" };

  let bestIndex = -1;
  let bestScore = -1;
  waitingQueue.forEach((candidate, i) => {
    if (candidate.user._id.toString() === socket.userId) return; // same user in another tab
    const score = matchScore(me, candidate);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  });

  const partnerSocket = bestIndex !== -1 && io.sockets.sockets.get(waitingQueue[bestIndex].socketId);
  if (!partnerSocket) {
    waitingQueue.push(me);
    socket.emit("match:waiting", { queueLength: waitingQueue.length });
    return;
  }

  const [partner] = waitingQueue.splice(bestIndex, 1);
  const roomId = `match-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  for (const s of [socket, partnerSocket]) {
    s.join(roomId);
    socketToRoom.set(s.id, roomId);
  }

  socket.emit("match:found", { roomId, partner: partner.user });
  partnerSocket.emit("match:found", { roomId, partner: me.user });
}

/* ---------------- Setup ---------------- */

export function setupSocket(server) {
  io = server;

  // Authenticate every socket with the same JWT cookie used by the REST API.
  io.use((socket, next) => {
    const userId = verifyToken(readCookie(socket.handshake.headers.cookie, "jwt"));
    if (!userId) return next(new Error("Unauthorized"));
    socket.userId = userId.toString();
    next();
  });

  io.on("connection", (socket) => {
    const { userId } = socket;

    if (offlineTimers.has(userId)) {
      // Reconnected within the grace period: nobody was told they went offline.
      clearTimeout(offlineTimers.get(userId));
      offlineTimers.delete(userId);
    } else if (!userSockets.has(userId)) {
      socket.broadcast.emit("presence:update", { userId, online: true });
    }
    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);

    socket.emit("presence:list", [...userSockets.keys()]);

    socket.on("match:find", ({ practiceLanguage } = {}) => {
      findMatch(socket, practiceLanguage).catch((err) => console.error("Matchmaking error:", err.message));
    });

    socket.on("match:cancel", () => removeFromQueue(socket.id));
    socket.on("match:leave", () => leaveRoom(socket));

    socket.on("disconnect", () => {
      removeFromQueue(socket.id);
      leaveRoom(socket);

      const sockets = userSockets.get(userId);
      sockets?.delete(socket.id);
      if (sockets && sockets.size === 0) {
        userSockets.delete(userId);
        offlineTimers.set(
          userId,
          setTimeout(() => {
            offlineTimers.delete(userId);
            if (!userSockets.has(userId)) io.emit("presence:update", { userId, online: false });
          }, OFFLINE_GRACE_MS)
        );
      }
    });
  });
}
