import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BellIcon,
  CompassIcon,
  HomeIcon,
  LogOutIcon,
  MenuIcon,
  MessageSquareIcon,
  SearchIcon,
  UserIcon,
} from "lucide-react";

import Logo from "./Logo";
import ThemeSelector from "./ThemeSelector";
import UserAvatar from "./UserAvatar";
import useAuthUser from "../hooks/useAuthUser";
import useLogout from "../hooks/useLogout";
import { getFriendRequests } from "../lib/api";

const NAV_ITEMS = [
  { label: "Home", path: "/", icon: HomeIcon },
  { label: "Messages", path: "/messages", icon: MessageSquareIcon },
  { label: "Explore", path: "/explore", icon: SearchIcon },
  { label: "Random match", path: "/match", icon: CompassIcon },
  { label: "Requests", path: "/notifications", icon: BellIcon, showRequestCount: true },
  { label: "Profile", path: "/profile", icon: UserIcon },
];

const Layout = ({ children }) => {
  const { authUser } = useAuthUser();
  const { logoutMutation } = useLogout();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Updated instantly through socket events; the interval is only a fallback.
  const { data: friendRequests } = useQuery({
    queryKey: ["friendRequests"],
    queryFn: getFriendRequests,
    refetchInterval: 60_000,
  });
  const requestCount = friendRequests?.incomingReqs?.length || 0;

  // Chat uses the full width of the screen.
  const isChat = location.pathname.startsWith("/chat");

  return (
    <div className={`drawer ${isChat ? "" : "lg:drawer-open"}`}>
      <input
        type="checkbox"
        className="drawer-toggle"
        checked={drawerOpen}
        onChange={(e) => setDrawerOpen(e.target.checked)}
      />

      <div className="drawer-content flex flex-col min-h-screen">
        <header className="navbar sticky top-0 z-30 h-14 min-h-14 bg-base-100 border-b border-base-300 px-4">
          <div className="flex-1 gap-2">
            <button
              className={`btn btn-ghost btn-sm btn-square ${isChat ? "" : "lg:hidden"}`}
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            >
              <MenuIcon className="size-5" />
            </button>
            <Link to="/" className={isChat ? "" : "lg:hidden"}>
              <Logo />
            </Link>
          </div>

          <div className="flex-none flex items-center gap-1">
            <ThemeSelector />
            <Link to="/profile" className="btn btn-ghost btn-sm btn-circle" aria-label="Profile">
              <UserAvatar user={authUser} size="sm" showStatus={false} />
            </Link>
            <button
              className="btn btn-ghost btn-sm btn-square"
              onClick={() => logoutMutation()}
              aria-label="Log out"
              title="Log out"
            >
              <LogOutIcon className="size-4" />
            </button>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>

      <aside className="drawer-side z-40">
        <label className="drawer-overlay" onClick={() => setDrawerOpen(false)} />
        <nav className="w-60 min-h-full bg-base-200 border-r border-base-300 flex flex-col">
          <div className="h-14 flex items-center px-4 border-b border-base-300">
            <Link to="/" onClick={() => setDrawerOpen(false)}>
              <Logo />
            </Link>
          </div>

          <ul className="menu gap-1 p-3 flex-1">
            {NAV_ITEMS.map(({ label, path, icon: Icon, showRequestCount }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  end
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) => (isActive ? "active" : "")}
                >
                  <Icon className="size-4" />
                  {label}
                  {showRequestCount && requestCount > 0 && (
                    <span className="badge badge-primary badge-sm ml-auto">{requestCount}</span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="p-3 border-t border-base-300 flex items-center gap-3">
            <UserAvatar user={authUser} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{authUser?.fullName}</p>
              <p className="text-xs opacity-60 truncate">{authUser?.email}</p>
            </div>
          </div>
        </nav>
      </aside>
    </div>
  );
};

export default Layout;
