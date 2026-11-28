import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { StreamChat } from "stream-chat";
import { Channel, Chat, MessageInput, MessageList, Thread, Window } from "stream-chat-react";
import { ArrowLeftIcon, VideoIcon } from "lucide-react";

import UserAvatar from "../components/UserAvatar";
import LanguageBadges from "../components/LanguageBadges";
import useAuthUser from "../hooks/useAuthUser";
import usePageTitle from "../hooks/usePageTitle";
import useStartCall from "../hooks/useStartCall";
import { prepareChat } from "../lib/api";
import { getErrorMessage } from "../lib/utils";
import { useIsOnline } from "../store/usePresenceStore";
import { useThemeStore } from "../store/useThemeStore";

const ChatPage = () => {
  const { id: partnerId } = useParams();
  const { authUser } = useAuthUser();
  const theme = useThemeStore((s) => s.theme);
  const isPartnerOnline = useIsOnline(partnerId);
  const { startCall, isStarting } = useStartCall();

  const [chat, setChat] = useState({ client: null, channel: null, partner: null });
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  usePageTitle(chat.partner ? `Chat with ${chat.partner.fullName}` : "Chat");

  // Match Stream's light/dark styles to the current DaisyUI theme.
  const streamTheme = useMemo(() => {
    const isDark = getComputedStyle(document.documentElement).colorScheme === "dark";
    return isDark ? "str-chat__theme-dark" : "str-chat__theme-light";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    let client = null;

    const connect = async () => {
      setError(null);
      setChat({ client: null, channel: null, partner: null });
      try {
        const { token, apiKey, channelId, targetUser } = await prepareChat(partnerId);
        if (cancelled) return;

        client = new StreamChat(apiKey);
        await client.connectUser(
          { id: authUser._id, name: authUser.fullName, image: authUser.profilePic },
          token
        );

        // Channel id is derived from both user ids, so both sides open the same channel.
        const channel = client.channel("messaging", channelId, { members: [authUser._id, partnerId] });
        await channel.watch();

        if (!cancelled) setChat({ client, channel, partner: targetUser });
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Could not connect to chat"));
      }
    };

    connect();

    return () => {
      cancelled = true;
      client?.disconnectUser().catch(() => {});
    };
  }, [partnerId, authUser._id, authUser.fullName, authUser.profilePic, attempt]);

  if (error) {
    return (
      <div className="max-w-md mx-auto p-6 text-center space-y-3">
        <p className="font-medium">Could not open this chat</p>
        <p className="text-sm opacity-70">{error}</p>
        <div className="flex justify-center gap-2">
          <Link to="/messages" className="btn btn-ghost btn-sm">
            Back
          </Link>
          <button className="btn btn-primary btn-sm" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!chat.channel) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  const { client, channel, partner } = chat;

  // Leave a link in the chat too, so the partner can join later if they miss the invite.
  const handleVideoCall = () => {
    const callId = [authUser._id, partner._id].sort().join("-");
    channel.sendMessage({ text: `Started a video call: ${window.location.origin}/call/${callId}` }).catch(() => {});
    startCall([partner._id]);
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] max-w-5xl mx-auto flex flex-col">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-base-300">
        <Link to="/messages" className="btn btn-ghost btn-sm btn-square" aria-label="Back to messages">
          <ArrowLeftIcon className="size-4" />
        </Link>
        <UserAvatar user={partner} size="md" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold truncate">{partner.fullName}</p>
          <p className="text-xs opacity-60">{isPartnerOnline ? "Online" : "Offline"}</p>
        </div>
        <div className="hidden md:block">
          <LanguageBadges user={partner} />
        </div>
        <button
          className="btn btn-primary btn-sm gap-2"
          onClick={handleVideoCall}
          disabled={isStarting}
        >
          <VideoIcon className="size-4" />
          Video call
        </button>
      </div>

      <div className="flex-1 min-h-0">
        <Chat client={client} theme={streamTheme}>
          <Channel channel={channel}>
            <Window>
              <MessageList />
              <MessageInput focus />
            </Window>
            <Thread />
          </Channel>
        </Chat>
      </div>
    </div>
  );
};

export default ChatPage;
