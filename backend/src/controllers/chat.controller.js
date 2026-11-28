import crypto from "crypto";
import mongoose from "mongoose";
import User from "../models/User.js";
import { STREAM_API_KEY, generateStreamToken, upsertStreamUser } from "../lib/stream.js";
import { PUBLIC_USER_FIELDS } from "../lib/auth.js";
import { notifyUser } from "../lib/socket.js";

// Same id for both users of a pair, independent of who starts the chat/call.
const pairId = (a, b) => [a.toString(), b.toString()].sort().join("-");

const isFriend = (user, otherId) => user.friends.some((id) => id.toString() === otherId.toString());

export async function getStreamToken(req, res) {
  const token = generateStreamToken(req.user._id);
  if (!token) {
    return res.status(503).json({ message: "Video/chat service is not configured" });
  }
  await upsertStreamUser(req.user);
  res.status(200).json({ token, apiKey: STREAM_API_KEY });
}

// Makes sure both users exist on Stream and returns everything the client needs to open the channel.
export async function prepareChat(req, res) {
  try {
    const { targetUserId } = req.params;
    if (!mongoose.isValidObjectId(targetUserId)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const targetUser = await User.findById(targetUserId).select(PUBLIC_USER_FIELDS);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }
    if (!isFriend(req.user, targetUser._id)) {
      return res.status(403).json({ message: "You can only chat with your partners" });
    }

    const token = generateStreamToken(req.user._id);
    if (!token) {
      return res.status(503).json({ message: "Chat service is not configured" });
    }

    await Promise.all([upsertStreamUser(req.user), upsertStreamUser(targetUser)]);

    res.status(200).json({
      token,
      apiKey: STREAM_API_KEY,
      channelId: pairId(req.user._id, targetUser._id),
      targetUser,
    });
  } catch (error) {
    console.error("Error in prepareChat controller:", error.message);
    res.status(500).json({ message: "Failed to start chat" });
  }
}

// Starts a call with one partner (1-on-1) or several partners (group) and notifies them.
export async function startCall(req, res) {
  try {
    const memberIds = [...new Set((req.body.memberIds || []).map(String))];

    if (memberIds.length === 0) {
      return res.status(400).json({ message: "Select at least one partner" });
    }
    if (memberIds.length > 7) {
      return res.status(400).json({ message: "Group calls are limited to 8 people" });
    }
    if (!memberIds.every((id) => isFriend(req.user, id))) {
      return res.status(403).json({ message: "You can only call your partners" });
    }

    const isGroup = memberIds.length > 1;
    const callId = isGroup
      ? `group-${crypto.randomBytes(8).toString("hex")}`
      : pairId(req.user._id, memberIds[0]);

    const caller = { _id: req.user._id, fullName: req.user.fullName, profilePic: req.user.profilePic };
    memberIds.forEach((id) => notifyUser(id, "call:invite", { callId, isGroup, caller }));

    res.status(200).json({ callId, isGroup });
  } catch (error) {
    console.error("Error in startCall controller:", error.message);
    res.status(500).json({ message: "Failed to start call" });
  }
}
