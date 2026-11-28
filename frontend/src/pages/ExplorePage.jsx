import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";

import UserCard from "../components/UserCard";
import ConnectButton from "../components/ConnectButton";
import EmptyState from "../components/EmptyState";
import usePageTitle from "../hooks/usePageTitle";
import usePartnerRequests from "../hooks/usePartnerRequests";
import { getRecommendedUsers } from "../lib/api";
import { LANGUAGES } from "../constants";
import { usePresenceStore } from "../store/usePresenceStore";

const ExplorePage = () => {
  usePageTitle("Explore");
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const onlineUsers = usePresenceStore((s) => s.onlineUsers);
  const { pendingIds, incomingIds, sendRequest, isSending } = usePartnerRequests();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: getRecommendedUsers,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (onlineOnly && !onlineUsers.has(u._id)) return false;
      if (language && u.nativeLanguage !== language && u.learningLanguage !== language) return false;
      if (!q) return true;
      return [u.fullName, u.location, u.bio, u.nativeLanguage, u.learningLanguage].some((field) =>
        field?.toLowerCase().includes(q)
      );
    });
  }, [users, search, language, onlineOnly, onlineUsers]);

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Explore</h1>
        <p className="text-sm opacity-70">Find learners by name, language or location.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <label className="input input-bordered flex items-center gap-2 flex-1">
          <SearchIcon className="size-4 opacity-60" />
          <input
            type="text"
            className="grow"
            placeholder="Search learners"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <select className="select select-bordered" value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="">All languages</option>
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang.toLowerCase()}>
              {lang}
            </option>
          ))}
        </select>
        <label className="label cursor-pointer gap-2 justify-start">
          <input
            type="checkbox"
            className="toggle toggle-primary toggle-sm"
            checked={onlineOnly}
            onChange={(e) => setOnlineOnly(e.target.checked)}
          />
          <span className="label-text">Online only</span>
        </label>
      </div>

      <p className="text-sm opacity-60">
        {filtered.length} of {users.length} learners
      </p>

      {isLoading ? (
        <span className="loading loading-spinner" />
      ) : filtered.length === 0 ? (
        <EmptyState icon={SearchIcon} title="No learners found" description="Try a different search or filter." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((user) => (
            <UserCard
              key={user._id}
              user={user}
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
    </div>
  );
};

export default ExplorePage;
