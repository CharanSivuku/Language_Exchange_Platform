import { useEffect, useState } from "react";
import { StreamVideoClient } from "@stream-io/video-react-sdk";
import { getStreamToken } from "../lib/api";
import { getErrorMessage } from "../lib/utils";

/**
 * Joins the Stream video call `callId` (creating it if needed) and leaves it on unmount.
 * Returns { client, call, status, error, retry }.
 */
export default function useVideoCall(callId, user) {
  const [state, setState] = useState({ client: null, call: null, status: "idle", error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!callId || !user) return;

    let cancelled = false;
    let client = null;
    let call = null;

    const join = async () => {
      setState({ client: null, call: null, status: "connecting", error: null });
      try {
        const { token, apiKey } = await getStreamToken();
        if (cancelled) return;

        client = new StreamVideoClient({
          apiKey,
          token,
          user: { id: user._id, name: user.fullName, image: user.profilePic },
        });
        call = client.call("default", callId);
        await call.join({ create: true });

        // Camera/mic may be blocked by the browser; the call still works without them.
        await call.camera.enable().catch(() => {});
        await call.microphone.enable().catch(() => {});

        if (!cancelled) setState({ client, call, status: "joined", error: null });
      } catch (err) {
        if (!cancelled) {
          setState({ client: null, call: null, status: "error", error: getErrorMessage(err, "Could not join the call") });
        }
      }
    };

    join();

    return () => {
      cancelled = true;
      call?.leave().catch(() => {});
      client?.disconnectUser().catch(() => {});
    };
  }, [callId, user, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
