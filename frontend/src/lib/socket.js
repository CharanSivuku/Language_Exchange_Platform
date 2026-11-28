import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.MODE === "development" ? "http://localhost:5001" : window.location.origin;

// One shared connection for the whole app. The server authenticates it with the JWT cookie.
export const socket = io(SOCKET_URL, {
  withCredentials: true,
  autoConnect: false,
});
