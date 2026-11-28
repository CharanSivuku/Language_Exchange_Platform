import mongoose from "mongoose";
import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";
import { upsertStreamUser } from "../lib/stream.js";
import { PUBLIC_USER_FIELDS } from "../lib/auth.js";
import { notifyUser } from "../lib/socket.js";

const publicProfile = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  profilePic: user.profilePic,
  nativeLanguage: user.nativeLanguage,
  learningLanguage: user.learningLanguage,
});

// All onboarded users except the current user and their partners.
export async function getRecommendedUsers(req, res) {
  try {
    const users = await User.find({
      _id: { $nin: [req.user._id, ...req.user.friends] },
      isOnboarded: true,
    }).select(PUBLIC_USER_FIELDS);

    res.status(200).json(users);
  } catch (error) {
    console.error("Error in getRecommendedUsers controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getMyFriends(req, res) {
  try {
    const user = await User.findById(req.user._id).populate("friends", PUBLIC_USER_FIELDS);
    res.status(200).json(user?.friends || []);
  } catch (error) {
    console.error("Error in getMyFriends controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function sendFriendRequest(req, res) {
  try {
    const myId = req.user._id.toString();
    const { id: recipientId } = req.params;

    if (!mongoose.isValidObjectId(recipientId)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    if (myId === recipientId) {
      return res.status(400).json({ message: "You can't send a request to yourself" });
    }

    const recipient = await User.findById(recipientId).select("friends");
    if (!recipient) {
      return res.status(404).json({ message: "User not found" });
    }
    if (recipient.friends.some((id) => id.toString() === myId)) {
      return res.status(400).json({ message: "You are already partners" });
    }

    const existingRequest = await FriendRequest.findOne({
      $or: [
        { sender: myId, recipient: recipientId },
        { sender: recipientId, recipient: myId },
      ],
    });
    if (existingRequest) {
      return res.status(400).json({ message: "A request already exists between you and this user" });
    }

    const friendRequest = await FriendRequest.create({ sender: myId, recipient: recipientId });

    notifyUser(recipientId, "request:new", { sender: publicProfile(req.user) });

    res.status(201).json(friendRequest);
  } catch (error) {
    console.error("Error in sendFriendRequest controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function acceptFriendRequest(req, res) {
  try {
    const friendRequest = await FriendRequest.findById(req.params.id);

    if (!friendRequest || friendRequest.status !== "pending") {
      return res.status(404).json({ message: "Request not found" });
    }
    if (friendRequest.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can't accept this request" });
    }

    friendRequest.status = "accepted";
    await friendRequest.save();

    await Promise.all([
      User.findByIdAndUpdate(friendRequest.sender, { $addToSet: { friends: friendRequest.recipient } }),
      User.findByIdAndUpdate(friendRequest.recipient, { $addToSet: { friends: friendRequest.sender } }),
    ]);

    notifyUser(friendRequest.sender, "request:accepted", { recipient: publicProfile(req.user) });

    res.status(200).json({ message: "Request accepted" });
  } catch (error) {
    console.error("Error in acceptFriendRequest controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function rejectFriendRequest(req, res) {
  try {
    const friendRequest = await FriendRequest.findById(req.params.id);

    if (!friendRequest || friendRequest.status !== "pending") {
      return res.status(404).json({ message: "Request not found" });
    }
    if (friendRequest.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can't decline this request" });
    }

    await friendRequest.deleteOne();
    notifyUser(friendRequest.sender, "requests:changed", {});

    res.status(200).json({ message: "Request declined" });
  } catch (error) {
    console.error("Error in rejectFriendRequest controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

// Incoming pending requests + requests I sent that were accepted.
export async function getFriendRequests(req, res) {
  try {
    const [incomingReqs, acceptedReqs] = await Promise.all([
      FriendRequest.find({ recipient: req.user._id, status: "pending" })
        .sort({ createdAt: -1 })
        .populate("sender", PUBLIC_USER_FIELDS),
      FriendRequest.find({ sender: req.user._id, status: "accepted" })
        .sort({ updatedAt: -1 })
        .populate("recipient", PUBLIC_USER_FIELDS),
    ]);

    res.status(200).json({ incomingReqs, acceptedReqs });
  } catch (error) {
    console.error("Error in getFriendRequests controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getOutgoingFriendReqs(req, res) {
  try {
    const outgoingRequests = await FriendRequest.find({
      sender: req.user._id,
      status: "pending",
    }).populate("recipient", PUBLIC_USER_FIELDS);

    res.status(200).json(outgoingRequests);
  } catch (error) {
    console.error("Error in getOutgoingFriendReqs controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function updateProfile(req, res) {
  try {
    const { fullName, bio, profilePic, nativeLanguage, learningLanguage, location } = req.body;

    if (!fullName?.trim()) {
      return res.status(400).json({ message: "Full name is required" });
    }
    if (nativeLanguage && nativeLanguage === learningLanguage) {
      return res.status(400).json({ message: "Native and learning language must be different" });
    }

    const update = { fullName: fullName.trim() };
    if (bio !== undefined) update.bio = bio.trim();
    if (location !== undefined) update.location = location.trim();
    if (profilePic) update.profilePic = profilePic;
    if (nativeLanguage) update.nativeLanguage = nativeLanguage;
    if (learningLanguage) update.learningLanguage = learningLanguage;

    const user = await User.findByIdAndUpdate(req.user._id, update, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!user) return res.status(404).json({ message: "User not found" });

    await upsertStreamUser(user);
    res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("Error in updateProfile controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function removeFriend(req, res) {
  try {
    const myId = req.user._id;
    const { id: friendId } = req.params;

    if (!mongoose.isValidObjectId(friendId)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    await Promise.all([
      User.findByIdAndUpdate(myId, { $pull: { friends: friendId } }),
      User.findByIdAndUpdate(friendId, { $pull: { friends: myId } }),
      FriendRequest.deleteMany({
        $or: [
          { sender: myId, recipient: friendId },
          { sender: friendId, recipient: myId },
        ],
      }),
    ]);

    notifyUser(friendId, "friends:changed", {});

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Error in removeFriend controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}
