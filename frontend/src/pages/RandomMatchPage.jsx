import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CompassIcon, RefreshCwIcon, SkipForwardIcon, UserPlusIcon, XIcon } from "lucide-react";

import VideoCall from "../components/VideoCall";
import UserAvatar from "../components/UserAvatar";
import LanguageBadges from "../components/LanguageBadges";
import useAuthUser from "../hooks/useAuthUser";
import usePageTitle from "../hooks/usePageTitle";
import usePartnerRequests from "../hooks/usePartnerRequests";
import useVideoCall from "../hooks/useVideoCall";
import { getUserFriends } from "../lib/api";
import { socket } from "../lib/socket";
import { capitalize } from "../lib/utils";
import { CONVERSATION_PROMPTS, LANGUAGES } from "../constants";

const randomPrompt = (current) => {
  const options = CONVERSATION_PROMPTS.filter((p) => p !== current);
  return options[Math.floor(Math.random() * options.length)];
};

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

const RandomMatchPage = () => {
  usePageTitle("Random match");
  const { authUser } = useAuthUser();
  const { pendingIds, sendRequest } = usePartnerRequests();
  const { data: friends = [] } = useQuery({ queryKey: ["friends"], queryFn: getUserFriends });

  const [language, setLanguage] = useState(authUser.learningLanguage || "any");
  const [status, setStatus] = useState("idle"); // idle | searching | matched
  const [match, setMatch] = useState(null); // { roomId, partner }
  const [prompt, setPrompt] = useState(() => randomPrompt());
  const [seconds, setSeconds] = useState(0);

  const video = useVideoCall(match?.roomId, authUser);

  // Matchmaking socket events
  useEffect(() => {
    const onFound = (data) => {
      setMatch(data);
      setStatus("matched");
      setSeconds(0);
      setPrompt((p) => randomPrompt(p));
    };
    const onPartnerLeft = () => {
      toast("Your partner left the call");
      setMatch(null);
      setStatus("idle");
    };

    socket.on("match:found", onFound);
    socket.on("match:partner_left", onPartnerLeft);

    return () => {
      socket.off("match:found", onFound);
      socket.off("match:partner_left", onPartnerLeft);
      // Leaving the page cancels the search / ends the match.
      socket.emit("match:cancel");
      socket.emit("match:leave");
    };
  }, []);

  // Call timer
  useEffect(() => {
    if (status !== "matched") return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  const startSearch = () => {
    setStatus("searching");
    socket.emit("match:find", { practiceLanguage: language });
  };

  const cancelSearch = () => {
    socket.emit("match:cancel");
    setStatus("idle");
  };

  const leaveMatch = () => {
    socket.emit("match:leave");
    setMatch(null);
    setStatus("idle");
  };

  const nextPartner = () => {
    leaveMatch();
    startSearch();
  };

  if (status === "matched" && match) {
    const { partner } = match;
    const isFriend = friends.some((f) => f._id === partner._id);
    const requestSent = pendingIds.has(partner._id);

    return (
      <div className="h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row">
        <div data-theme="verba" className="flex-1 min-h-0 bg-base-100">
          {video.status === "joined" ? (
            <VideoCall client={video.client} call={video.call} onLeave={leaveMatch} />
          ) : video.status === "error" ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-center p-4">
              <p className="text-sm">{video.error}</p>
              <button className="btn btn-primary btn-sm" onClick={video.retry}>
                Try again
              </button>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          )}
        </div>

        <aside className="lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-base-300 p-4 space-y-4 overflow-y-auto">
          <div className="flex items-center gap-3">
            <UserAvatar user={partner} size="lg" />
            <div className="min-w-0">
              <p className="font-semibold truncate">{partner.fullName}</p>
              <p className="text-xs opacity-60">{partner.location}</p>
            </div>
            <span className="ml-auto font-mono text-sm opacity-70">{formatTime(seconds)}</span>
          </div>
          <LanguageBadges user={partner} />

          <div className="rounded-box bg-base-200 border border-base-300 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase opacity-60">Conversation prompt</span>
              <button
                className="btn btn-ghost btn-xs btn-square"
                onClick={() => setPrompt((p) => randomPrompt(p))}
                aria-label="New prompt"
              >
                <RefreshCwIcon className="size-3" />
              </button>
            </div>
            <p className="text-sm">{prompt}</p>
          </div>

          <div className="grid gap-2">
            {!isFriend && (
              <button
                className="btn btn-outline btn-sm"
                onClick={() => sendRequest(partner._id)}
                disabled={requestSent}
              >
                <UserPlusIcon className="size-4" />
                {requestSent ? "Request sent" : "Send partner request"}
              </button>
            )}
            <button className="btn btn-primary btn-sm" onClick={nextPartner}>
              <SkipForwardIcon className="size-4" />
              Next partner
            </button>
            <button className="btn btn-ghost btn-sm" onClick={leaveMatch}>
              <XIcon className="size-4" />
              End
            </button>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Random match</h1>
        <p className="text-sm opacity-70">
          Get paired with an online learner for a video call. Native speakers of the language you pick are
          preferred, especially if they want to learn {capitalize(authUser.nativeLanguage)}.
        </p>
      </div>

      <div className="card bg-base-200 border border-base-300">
        <div className="card-body gap-4">
          {status === "searching" ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="loading loading-dots loading-lg text-primary" />
              <p className="font-medium">Looking for a partner...</p>
              <p className="text-sm opacity-70">This can take a while if few people are online.</p>
              <button className="btn btn-ghost btn-sm" onClick={cancelSearch}>
                Cancel
              </button>
            </div>
          ) : (
            <>
              <label className="form-control">
                <span className="label-text mb-1">Language to practice</span>
                <select className="select select-bordered" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option value="any">Any language</option>
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang.toLowerCase()}>
                      {lang}
                    </option>
                  ))}
                </select>
              </label>
              <button className="btn btn-primary" onClick={startSearch}>
                <CompassIcon className="size-4" />
                Find a partner
              </button>
              <p className="text-xs opacity-60">
                Your browser will ask for camera and microphone access when the call starts.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RandomMatchPage;
