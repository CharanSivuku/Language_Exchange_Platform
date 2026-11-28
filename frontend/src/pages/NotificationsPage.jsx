import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { BellIcon, MessageSquareIcon } from "lucide-react";

import UserCard from "../components/UserCard";
import UserAvatar from "../components/UserAvatar";
import EmptyState from "../components/EmptyState";
import usePageTitle from "../hooks/usePageTitle";
import { acceptFriendRequest, getFriendRequests, rejectFriendRequest } from "../lib/api";
import { getErrorMessage } from "../lib/utils";

const NotificationsPage = () => {
  usePageTitle("Requests");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["friendRequests"],
    queryFn: getFriendRequests,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
    queryClient.invalidateQueries({ queryKey: ["friends"] });
    queryClient.invalidateQueries({ queryKey: ["users"] });
  };

  const accept = useMutation({
    mutationFn: acceptFriendRequest,
    onSuccess: () => {
      toast.success("Request accepted. You can now chat and call.");
      refresh();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const decline = useMutation({
    mutationFn: rejectFriendRequest,
    onSuccess: refresh,
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const incoming = data?.incomingReqs?.filter((r) => r.sender) || [];
  const accepted = data?.acceptedReqs?.filter((r) => r.recipient) || [];
  const busy = accept.isPending || decline.isPending;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Requests</h1>
        <p className="text-sm opacity-70">Partner requests you received and requests that were accepted.</p>
      </div>

      {isLoading ? (
        <span className="loading loading-spinner" />
      ) : incoming.length === 0 && accepted.length === 0 ? (
        <EmptyState
          icon={BellIcon}
          title="No requests"
          description="New partner requests will appear here."
          action={
            <Link to="/explore" className="btn btn-primary btn-sm">
              Find partners
            </Link>
          }
        />
      ) : (
        <>
          {incoming.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold">Received ({incoming.length})</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {incoming.map((request) => (
                  <UserCard
                    key={request._id}
                    user={request.sender}
                    actions={
                      <div className="flex w-full gap-2">
                        <button
                          className="btn btn-primary btn-sm flex-1"
                          onClick={() => accept.mutate(request._id)}
                          disabled={busy}
                        >
                          Accept
                        </button>
                        <button
                          className="btn btn-ghost btn-sm flex-1"
                          onClick={() => decline.mutate(request._id)}
                          disabled={busy}
                        >
                          Decline
                        </button>
                      </div>
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {accepted.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold">Accepted</h2>
              <ul className="rounded-box border border-base-300 bg-base-200 divide-y divide-base-300">
                {accepted.map((request) => (
                  <li key={request._id} className="flex items-center gap-3 p-3">
                    <UserAvatar user={request.recipient} size="md" />
                    <p className="text-sm flex-1">
                      <span className="font-medium">{request.recipient.fullName}</span> accepted your request
                    </p>
                    <Link to={`/chat/${request.recipient._id}`} className="btn btn-ghost btn-sm gap-2">
                      <MessageSquareIcon className="size-4" />
                      Chat
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default NotificationsPage;
