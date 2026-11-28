import { useMemo } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { CompassIcon, MessageSquareIcon, SearchIcon, UsersIcon } from "lucide-react";

import UserAvatar from "../components/UserAvatar";
import UserCard from "../components/UserCard";
import ConnectButton from "../components/ConnectButton";
import EmptyState from "../components/EmptyState";
import { LanguageFlag } from "../components/LanguageBadges";
import useAuthUser from "../hooks/useAuthUser";
import usePageTitle from "../hooks/usePageTitle";
import usePartnerRequests from "../hooks/usePartnerRequests";
import { getRecommendedUsers, getUserFriends } from "../lib/api";
import { capitalize } from "../lib/utils";
import { usePresenceStore } from "../store/usePresenceStore";

const SUGGESTION_LIMIT = 6;

// 2 = they speak what I learn and learn what I speak, 1 = they speak what I learn, 0 = other.
const compatibility = (me, other) => {
  const speaksMyTarget = other.nativeLanguage === me.learningLanguage;
  const learnsMyNative = other.learningLanguage === me.nativeLanguage;
  return speaksMyTarget && learnsMyNative ? 2 : speaksMyTarget ? 1 : 0;
};

const HomePage = () => {
  usePageTitle("Home");
  const { authUser } = useAuthUser();
  const onlineUsers = usePresenceStore((s) => s.onlineUsers);
  const { pendingIds, incomingIds, sendRequest, isSending } = usePartnerRequests();

  const { data: friends = [], isLoading: loadingFriends } = useQuery({
    queryKey: ["friends"],
    queryFn: getUserFriends,
  });
  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["users"],
    queryFn: getRecommendedUsers,
  });

  // Best language matches first, online users before offline ones.
  const suggestions = useMemo(
    () =>
      [...users]
        .sort(
          (a, b) =>
            compatibility(authUser, b) - compatibility(authUser, a) ||
            onlineUsers.has(b._id) - onlineUsers.has(a._id)
        )
        .slice(0, SUGGESTION_LIMIT),
    [users, authUser, onlineUsers]
  );

  const onlineFriends = friends.filter((f) => onlineUsers.has(f._id)).length;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Hi, {authUser.fullName.split(" ")[0]}</h1>
          <p className="text-sm opacity-70 flex items-center gap-1.5">
            Learning <LanguageFlag language={authUser.learningLanguage} />
            {capitalize(authUser.learningLanguage)} · Native <LanguageFlag language={authUser.nativeLanguage} />
            {capitalize(authUser.nativeLanguage)}
          </p>
        </div>
        <Link to="/match" className="btn btn-primary btn-sm gap-2">
          <CompassIcon className="size-4" />
          Random match
        </Link>
      </div>

      {/* Partners */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">
            Your partners{" "}
            <span className="text-sm font-normal opacity-60">
              ({friends.length}, {onlineFriends} online)
            </span>
          </h2>
          <Link to="/messages" className="link link-hover text-sm">
            View all
          </Link>
        </div>

        {loadingFriends ? (
          <span className="loading loading-spinner" />
        ) : friends.length === 0 ? (
          <p className="text-sm opacity-70">
            You have no partners yet. Send a request to someone below to start chatting.
          </p>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {friends.map((friend) => (
              <Link
                key={friend._id}
                to={`/chat/${friend._id}`}
                className="flex items-center gap-3 rounded-box border border-base-300 bg-base-200 px-3 py-2 shrink-0 hover:border-primary"
              >
                <UserAvatar user={friend} size="md" />
                <div className="text-sm">
                  <p className="font-medium">{friend.fullName}</p>
                  <p className="text-xs opacity-60">{capitalize(friend.nativeLanguage)}</p>
                </div>
                <MessageSquareIcon className="size-4 opacity-60 ml-2" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Suggestions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Suggested partners</h2>
          <Link to="/explore" className="btn btn-ghost btn-sm gap-2">
            <SearchIcon className="size-4" />
            Explore all
          </Link>
        </div>

        {loadingUsers ? (
          <span className="loading loading-spinner" />
        ) : suggestions.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="No suggestions right now"
            description="New learners will show up here when they join."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((user) => (
              <UserCard
                key={user._id}
                user={user}
                note={compatibility(authUser, user) === 2 ? "Mutual match" : null}
                actions={
                  <ConnectButton
                    isPending={pendingIds.has(user._id)}
                    isIncoming={incomingIds.has(user._id)}
                    isSending={isSending(user._id)}
                    onClick={() => sendRequest(user._id)}
                  />
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default HomePage;
