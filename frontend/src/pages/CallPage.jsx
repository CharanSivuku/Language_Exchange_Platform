import { useNavigate, useParams } from "react-router";
import toast from "react-hot-toast";
import { ArrowLeftIcon, LinkIcon } from "lucide-react";

import VideoCall from "../components/VideoCall";
import useAuthUser from "../hooks/useAuthUser";
import usePageTitle from "../hooks/usePageTitle";
import useVideoCall from "../hooks/useVideoCall";

const CallPage = () => {
  const { id: callId } = useParams();
  const isGroup = callId.startsWith("group-");
  usePageTitle(isGroup ? "Group call" : "Video call");

  const navigate = useNavigate();
  const { authUser } = useAuthUser();
  const { client, call, status, error, retry } = useVideoCall(callId, authUser);

  const leave = () => navigate("/messages");

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast.success("Call link copied");
  };

  return (
    <div data-theme="verba" className="h-screen flex flex-col bg-base-100 text-base-content">
      <header className="h-14 shrink-0 flex items-center justify-between px-4 border-b border-base-300">
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost btn-sm btn-square" onClick={leave} aria-label="Back">
            <ArrowLeftIcon className="size-4" />
          </button>
          <h1 className="font-semibold">{isGroup ? "Group call" : "Video call"}</h1>
        </div>
        <button className="btn btn-ghost btn-sm gap-2" onClick={copyLink}>
          <LinkIcon className="size-4" />
          Copy link
        </button>
      </header>

      <main className="flex-1 min-h-0">
        {status === "joined" ? (
          <VideoCall client={client} call={call} onLeave={leave} />
        ) : status === "error" ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 p-4 text-center">
            <p className="font-medium">Could not join the call</p>
            <p className="text-sm opacity-70 max-w-sm">{error}</p>
            <div className="flex gap-2">
              <button className="btn btn-ghost btn-sm" onClick={leave}>
                Back
              </button>
              <button className="btn btn-primary btn-sm" onClick={retry}>
                Try again
              </button>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3">
            <span className="loading loading-spinner loading-lg text-primary" />
            <p className="text-sm opacity-70">Joining call...</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default CallPage;
