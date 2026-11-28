import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { MessageSquareIcon, SearchIcon, UserMinusIcon, UsersIcon, VideoIcon } from "lucide-react";

import UserCard from "../components/UserCard";
import EmptyState from "../components/EmptyState";
import ConfirmDialog from "../components/ConfirmDialog";
import GroupCallDialog from "../components/GroupCallDialog";
import usePageTitle from "../hooks/usePageTitle";
import useStartCall from "../hooks/useStartCall";
import { getUserFriends, removeFriend } from "../lib/api";
import { getErrorMessage } from "../lib/utils";
import { usePresenceStore } from "../store/usePresenceStore";

const MessagesPage = () => {
  usePageTitle("Messages");
  const queryClient = useQueryClient();
  const onlineUsers = usePresenceStore((s) => s.onlineUsers);
  const { startCall, isStarting } = useStartCall();

  const [search, setSearch] = useState("");
  const [friendToRemove, setFriendToRemove] = useState(null);
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);

  const { data: friends = [], isLoading } = useQuery({
    queryKey: ["friends"],
    queryFn: getUserFriends,
  });

  const { mutate: remove, isPending: isRemoving } = useMutation({
    mutationFn: removeFriend,
    onSuccess: () => {
      toast.success(`${friendToRemove.fullName} was removed from your partners`);
      setFriendToRemove(null);
      queryClient.invalidateQueries({ queryKey: ["friends"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  // Online partners first, then alphabetical.
  const visibleFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    return friends
      .filter((f) => !q || f.fullName.toLowerCase().includes(q) || f.nativeLanguage?.includes(q))
      .sort(
        (a, b) =>
          onlineUsers.has(b._id) - onlineUsers.has(a._id) || a.fullName.localeCompare(b.fullName)
      );
  }, [friends, search, onlineUsers]);

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Messages</h1>
          <p className="text-sm opacity-70">Chat or call any of your {friends.length} partners.</p>
        </div>
        <button
          className="btn btn-outline btn-sm gap-2"
          onClick={() => setGroupDialogOpen(true)}
          disabled={friends.length < 2}
          title={friends.length < 2 ? "You need at least 2 partners for a group call" : ""}
        >
          <UsersIcon className="size-4" />
          Group call
        </button>
      </div>

      {friends.length > 0 && (
        <label className="input input-bordered flex items-center gap-2 max-w-md">
          <SearchIcon className="size-4 opacity-60" />
          <input
            type="text"
            className="grow"
            placeholder="Search partners"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      )}

      {isLoading ? (
        <span className="loading loading-spinner" />
      ) : friends.length === 0 ? (
        <EmptyState
          icon={MessageSquareIcon}
          title="No partners yet"
          description="When someone accepts your request (or you accept theirs), you can chat and call here."
          action={
            <Link to="/explore" className="btn btn-primary btn-sm">
              Find partners
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleFriends.map((friend) => (
            <UserCard
              key={friend._id}
              user={friend}
              actions={
                <div className="flex w-full gap-2">
                  <Link to={`/chat/${friend._id}`} className="btn btn-primary btn-sm flex-1">
                    <MessageSquareIcon className="size-4" />
                    Chat
                  </Link>
                  <button
                    className="btn btn-outline btn-sm flex-1"
                    onClick={() => startCall([friend._id])}
                    disabled={isStarting}
                  >
                    <VideoIcon className="size-4" />
                    Call
                  </button>
                  <button
                    className="btn btn-ghost btn-sm btn-square"
                    onClick={() => setFriendToRemove(friend)}
                    aria-label={`Remove ${friend.fullName}`}
                    title="Remove partner"
                  >
                    <UserMinusIcon className="size-4" />
                  </button>
                </div>
              }
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(friendToRemove)}
        title={`Remove ${friendToRemove?.fullName}?`}
        message="You will no longer be partners. Your chat history stays, but you'll need a new request to talk again."
        confirmLabel="Remove"
        loading={isRemoving}
        onConfirm={() => remove(friendToRemove._id)}
        onCancel={() => setFriendToRemove(null)}
      />

      <GroupCallDialog
        open={groupDialogOpen}
        friends={visibleFriends}
        isStarting={isStarting}
        onStart={(ids) => startCall(ids)}
        onClose={() => setGroupDialogOpen(false)}
      />
    </div>
  );
};

export default MessagesPage;
