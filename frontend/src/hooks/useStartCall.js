import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { startCall } from "../lib/api";
import { getErrorMessage } from "../lib/utils";

// Asks the server for a call id (which also notifies the invited partners), then opens the call.
export default function useStartCall() {
  const navigate = useNavigate();

  const { mutate, isPending } = useMutation({
    mutationFn: startCall,
    onSuccess: ({ callId }) => navigate(`/call/${callId}`),
    onError: (error) => toast.error(getErrorMessage(error, "Could not start the call")),
  });

  return { startCall: mutate, isStarting: isPending };
}
