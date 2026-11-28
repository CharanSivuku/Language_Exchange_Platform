import { axiosInstance } from "./axios";

const get = (url) => axiosInstance.get(url).then((res) => res.data);
const post = (url, body) => axiosInstance.post(url, body).then((res) => res.data);
const put = (url, body) => axiosInstance.put(url, body).then((res) => res.data);
const del = (url) => axiosInstance.delete(url).then((res) => res.data);

// Auth
export const signup = (data) => post("/auth/signup", data);
export const login = (data) => post("/auth/login", data);
export const logout = () => post("/auth/logout");
export const completeOnboarding = (data) => post("/auth/onboarding", data);

// Returns null instead of throwing when the user is not logged in.
export const getAuthUser = async () => {
  try {
    return await get("/auth/me");
  } catch {
    return null;
  }
};

// Users & partners
export const getRecommendedUsers = () => get("/users");
export const getUserFriends = () => get("/users/friends");
export const removeFriend = (friendId) => del(`/users/friends/${friendId}`);
export const updateUserProfile = (data) => put("/users/profile", data);

// Partner requests
export const sendFriendRequest = (userId) => post(`/users/friend-request/${userId}`);
export const acceptFriendRequest = (requestId) => put(`/users/friend-request/${requestId}/accept`);
export const rejectFriendRequest = (requestId) => put(`/users/friend-request/${requestId}/reject`);
export const getFriendRequests = () => get("/users/friend-requests");
export const getOutgoingFriendReqs = () => get("/users/outgoing-friend-requests");

// Chat & video
export const getStreamToken = () => get("/chat/token");
export const prepareChat = (targetUserId) => post(`/chat/prepare/${targetUserId}`);
export const startCall = (memberIds) => post("/chat/call", { memberIds });
