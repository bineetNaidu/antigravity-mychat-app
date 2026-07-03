import { Router } from "express";
import { eq, or, and } from "drizzle-orm";
import { db } from "../db";
import { friendships, messages } from "../db/schema";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { messageLimiter } from "../middleware/rateLimiter";
import { io, userSockets } from "../server";

const router = Router();

// Get message history with a friend
router.get("/:friendId", authMiddleware, async (req: AuthRequest, res) => {
  const { friendId } = req.params;
  const currentUserId = req.userId!;

  try {
    // Check if friends
    const [isFriend] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId1, currentUserId), eq(friendships.userId2, friendId)),
          and(eq(friendships.userId1, friendId), eq(friendships.userId2, currentUserId))
        )
      );

    if (!isFriend) {
      return res.status(403).json({ error: "You must be friends to chat" });
    }

    const chatHistory = await db
      .select()
      .from(messages)
      .where(
        or(
          and(eq(messages.senderId, currentUserId), eq(messages.receiverId, friendId)),
          and(eq(messages.senderId, friendId), eq(messages.receiverId, currentUserId))
        )
      )
      .orderBy(messages.createdAt);

    return res.json(chatHistory);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch messages" });
  }
});

// Mark messages as read
router.post("/read", authMiddleware, async (req: AuthRequest, res) => {
  const { friendId } = req.body;
  const currentUserId = req.userId!;

  if (!friendId) return res.status(400).json({ error: "Friend ID required" });

  try {
    await db
      .update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.senderId, friendId), eq(messages.receiverId, currentUserId)));

    const senderSocketId = userSockets.get(friendId);
    if (senderSocketId) {
      io.to(senderSocketId).emit("messages_read", { readerId: currentUserId });
    }

    return res.json({ message: "Messages marked as read" });
  } catch (err) {
    return res.status(500).json({ error: "Failed to mark read" });
  }
});

// Send Message
router.post("/", authMiddleware, messageLimiter, async (req: AuthRequest, res) => {
  const { receiverId, content } = req.body;
  const senderId = req.userId!;

  if (!receiverId || !content) {
    return res.status(400).json({ error: "Receiver and content required" });
  }

  try {
    const [isFriend] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId1, senderId), eq(friendships.userId2, receiverId)),
          and(eq(friendships.userId1, receiverId), eq(friendships.userId2, senderId))
        )
      );

    if (!isFriend) {
      return res.status(403).json({ error: "You must be friends to chat" });
    }

    const [newMsg] = await db
      .insert(messages)
      .values({
        senderId,
        receiverId,
        content,
      })
      .returning();

    // Broadcast message via socket to room
    const roomName = [senderId, receiverId].sort().join("-");
    io.to(roomName).emit("new_message", newMsg);

    return res.status(201).json(newMsg);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to send message" });
  }
});

export default router;
