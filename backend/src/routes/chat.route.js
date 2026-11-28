import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getStreamToken, prepareChat, startCall } from "../controllers/chat.controller.js";

const router = express.Router();

router.use(protectRoute);

router.get("/token", getStreamToken);
router.post("/prepare/:targetUserId", prepareChat);
router.post("/call", startCall);

export default router;
