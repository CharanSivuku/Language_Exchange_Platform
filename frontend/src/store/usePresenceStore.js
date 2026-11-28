import { create } from "zustand";

// Set of user ids that currently have at least one open socket.
export const usePresenceStore = create((set) => ({
  onlineUsers: new Set(),
  setOnlineUsers: (ids) => set({ onlineUsers: new Set(ids) }),
  setUserOnline: (userId, online) =>
    set((state) => {
      const next = new Set(state.onlineUsers);
      if (online) next.add(userId);
      else next.delete(userId);
      return { onlineUsers: next };
    }),
}));

export const useIsOnline = (userId) =>
  usePresenceStore((state) => Boolean(userId) && state.onlineUsers.has(userId.toString()));
