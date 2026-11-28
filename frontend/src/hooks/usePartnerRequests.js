import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getFriendRequests, getOutgoingFriendReqs, sendFriendRequest } from "../lib/api";
import { getErrorMessage } from "../lib/utils";

// Tracks pending requests in both directions and lets me send new ones.
export default function usePartnerRequests() {
  const queryClient = useQueryClient();

  const { data: outgoing = [] } = useQuery({
    queryKey: ["outgoingFriendReqs"],
    queryFn: getOutgoingFriendReqs,
  });

  const { data: requests } = useQuery({
    queryKey: ["friendRequests"],
    queryFn: getFriendRequests,
  });

  const pendingIds = useMemo(() => new Set(outgoing.map((req) => req.recipient?._id)), [outgoing]);
  const incomingIds = useMemo(
    () => new Set((requests?.incomingReqs || []).map((req) => req.sender?._id)),
    [requests]
  );

  const { mutate, isPending, variables } = useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: () => {
      toast.success("Request sent");
      queryClient.invalidateQueries({ queryKey: ["outgoingFriendReqs"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return {
    pendingIds,
    incomingIds,
    sendRequest: mutate,
    isSending: (userId) => isPending && variables === userId,
  };
}
