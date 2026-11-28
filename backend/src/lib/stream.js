import { StreamChat } from "stream-chat";
import "dotenv/config";

export const STREAM_API_KEY = process.env.STREAM_API_KEY;
const STREAM_API_SECRET = process.env.STREAM_API_SECRET;

if (!STREAM_API_KEY || !STREAM_API_SECRET) {
  console.warn("STREAM_API_KEY / STREAM_API_SECRET are not set. Chat and video will not work.");
}

const streamClient =
  STREAM_API_KEY && STREAM_API_SECRET ? StreamChat.getInstance(STREAM_API_KEY, STREAM_API_SECRET) : null;

// Creates or updates the user on Stream so chat/video show the latest name and avatar.
export const upsertStreamUser = async (user) => {
  if (!streamClient) return;
  try {
    await streamClient.upsertUsers([
      { id: user._id.toString(), name: user.fullName, image: user.profilePic || "" },
    ]);
  } catch (error) {
    console.error("Error upserting Stream user:", error.message);
  }
};

export const generateStreamToken = (userId) => {
  if (!streamClient) return null;
  return streamClient.createToken(userId.toString());
};
