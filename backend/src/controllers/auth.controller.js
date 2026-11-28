import User from "../models/User.js";
import { upsertStreamUser } from "../lib/stream.js";
import { cookieOptions, setAuthCookie } from "../lib/auth.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Never send the password hash back to the client.
const sanitize = (user) => {
  const obj = user.toObject();
  delete obj.password;
  return obj;
};

export async function signup(req, res) {
  try {
    const fullName = req.body.fullName?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password || !fullName) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }
    if (await User.exists({ email })) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    const seed = encodeURIComponent(fullName);
    const user = await User.create({
      email,
      fullName,
      password,
      profilePic: `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}&backgroundColor=b6e3f4`,
    });

    await upsertStreamUser(user);
    setAuthCookie(res, user._id);
    res.status(201).json({ success: true, user: sanitize(user) });
  } catch (error) {
    console.error("Error in signup controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function login(req, res) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    setAuthCookie(res, user._id);
    res.status(200).json({ success: true, user: sanitize(user) });
  } catch (error) {
    console.error("Error in login controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export function logout(req, res) {
  res.clearCookie("jwt", cookieOptions);
  res.status(200).json({ success: true });
}

export async function onboard(req, res) {
  try {
    const { fullName, bio, nativeLanguage, learningLanguage, location, profilePic } = req.body;

    const missingFields = Object.entries({ fullName, bio, nativeLanguage, learningLanguage, location })
      .filter(([, value]) => !value?.trim())
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return res.status(400).json({ message: "All fields are required", missingFields });
    }
    if (nativeLanguage === learningLanguage) {
      return res.status(400).json({ message: "Native and learning language must be different" });
    }

    // Only these fields can be set by the client.
    const update = {
      fullName: fullName.trim(),
      bio: bio.trim(),
      nativeLanguage,
      learningLanguage,
      location: location.trim(),
      isOnboarded: true,
    };
    if (profilePic) update.profilePic = profilePic;

    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    await upsertStreamUser(user);
    res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("Error in onboard controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}
