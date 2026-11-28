import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { socket } from "../lib/socket";
import { usePresenceStore } from "../store/usePresenceStore";

/**
 * Connects the shared socket while the user is logged in and handles app-wide events:
 * presence (online/offline), partner requests and incoming call invites.
 */
export default function useSocket(userId) {
  const queryClient = useQueryClient();
  // navigate changes on every route change; keep it in a ref so the socket isn't reconnected.
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const { setOnlineUsers, setUserOnline } = usePresenceStore();

  useEffect(() => {
    if (!userId) return;

    const refreshRequests = () => {
      queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
      queryClient.invalidateQueries({ queryKey: ["outgoingFriendReqs"] });
    };
    const refreshFriends = () => {
      queryClient.invalidateQueries({ queryKey: ["friends"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    };

    const handlers = {
      "presence:list": setOnlineUsers,
      "presence:update": ({ userId: id, online }) => setUserOnline(id, online),
      "request:new": ({ sender }) => {
        toast(`${sender.fullName} sent you a partner request`);
        refreshRequests();
      },
      "request:accepted": ({ recipient }) => {
        toast.success(`${recipient.fullName} accepted your partner request`);
        refreshRequests();
        refreshFriends();
      },
      "requests:changed": refreshRequests,
      "friends:changed": refreshFriends,
      "call:invite": ({ callId, isGroup, caller }) => {
        toast(
          (t) => (
            <div className="flex items-center gap-3">
              <span className="text-sm">
                <b>{caller.fullName}</b> is inviting you to a {isGroup ? "group " : ""}call
              </span>
              <button
                className="btn btn-primary btn-xs"
                onClick={() => {
                  toast.dismiss(t.id);
                  navigateRef.current(`/call/${callId}`);
                }}
              >
                Join
              </button>
            </div>
          ),
          { duration: 30000 }
        );
      },
    };

    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    socket.connect();

    return () => {
      Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
      socket.disconnect();
    };
  }, [userId, queryClient, setOnlineUsers, setUserOnline]);
}
