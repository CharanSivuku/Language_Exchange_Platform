import User from "../models/User.js";
import { verifyToken } from "../lib/auth.js";

export const protectRoute = async (req, res, next) => {
  try {
    const userId = verifyToken(req.cookies.jwt);
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Error in protectRoute middleware:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
