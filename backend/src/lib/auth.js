import jwt from "jsonwebtoken";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
};

export function setAuthCookie(res, userId) {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET_KEY, { expiresIn: "7d" });
  res.cookie("jwt", token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS });
}

// Returns the user id stored in a token, or null if the token is missing/invalid.
export function verifyToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET_KEY).userId;
  } catch {
    return null;
  }
}

// Minimal cookie header parser (used for the socket handshake).
export function readCookie(cookieHeader = "", name) {
  for (const part of cookieHeader.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export const PUBLIC_USER_FIELDS = "fullName profilePic nativeLanguage learningLanguage bio location";
