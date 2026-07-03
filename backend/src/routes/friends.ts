import { Router } from "express";
import { eq, or, and, ne, like, sql, desc } from "drizzle-orm";
import { db } from "../db";
import { users, friendships, friendRequests, messages } from "../db/schema";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { redisClient } from "../db/redis";
import { io, userSockets } from "../server";

const router = Router();

// Search users
router.get("/search", authMiddleware, async (req: AuthRequest, res) => {
  const query = req.query.query as string;
  if (!query) return res.json([]);

  try {
    const matchingUsers = await db
      .select({
        id: users.id,
        username: users.username,
        avatarBg: users.avatarBg,
      })
      .from(users)
      .where(and(like(users.username, `%${query}%`), ne(users.id, req.userId!)))
      .limit(10);

    return res.json(matchingUsers);
  } catch (err) {
    return res.status(500).json({ error: "Search failed" });
  }
});

// Send Friend Request
router.post("/request", authMiddleware, async (req: AuthRequest, res) => {
  const { receiverId } = req.body;
  const senderId = req.userId!;

  if (!receiverId || receiverId === senderId) {
    return res.status(400).json({ error: "Invalid receiver" });
  }

  try {
    const [existingFriendship] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId1, senderId), eq(friendships.userId2, receiverId)),
          and(eq(friendships.userId1, receiverId), eq(friendships.userId2, senderId))
        )
      );

    if (existingFriendship) {
      return res.status(400).json({ error: "Already friends" });
    }

    const [existingRequest] = await db
      .select()
      .from(friendRequests)
      .where(
        or(
          and(eq(friendRequests.senderId, senderId), eq(friendRequests.receiverId, receiverId)),
          and(eq(friendRequests.senderId, receiverId), eq(friendRequests.receiverId, senderId))
        )
      );

    if (existingRequest) {
      return res.status(400).json({ error: "Friend request already sent or pending" });
    }

    const [newRequest] = await db
      .insert(friendRequests)
      .values({ senderId, receiverId })
      .returning();

    const [senderInfo] = await db
      .select({ id: users.id, username: users.username, avatarBg: users.avatarBg })
      .from(users)
      .where(eq(users.id, senderId));

    const receiverSocketId = userSockets.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("friend_request_received", {
        id: newRequest.id,
        sender: senderInfo,
      });
    }

    return res.status(201).json({ message: "Friend request sent successfully" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to send request" });
  }
});

// Accept Friend Request
router.post("/request/accept", authMiddleware, async (req: AuthRequest, res) => {
  const { requestId } = req.body;
  const currentUserId = req.userId!;

  if (!requestId) return res.status(400).json({ error: "Request ID required" });

  try {
    const [request] = await db
      .select()
      .from(friendRequests)
      .where(and(eq(friendRequests.id, requestId), eq(friendRequests.receiverId, currentUserId)));

    if (!request) {
      return res.status(404).json({ error: "Friend request not found" });
    }

    // Insert friendship
    await db.insert(friendships).values({
      userId1: request.senderId,
      userId2: request.receiverId,
    });

    // Delete request
    await db.delete(friendRequests).where(eq(friendRequests.id, requestId));

    // Notify users
    const senderSocketId = userSockets.get(request.senderId);
    const receiverSocketId = userSockets.get(currentUserId);
    
    if (senderSocketId) io.to(senderSocketId).emit("friend_request_accepted", { friendId: currentUserId });
    if (receiverSocketId) io.to(receiverSocketId).emit("friend_request_accepted", { friendId: request.senderId });

    return res.json({ message: "Friend request accepted" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to accept request" });
  }
});

// Decline/Cancel Friend Request
router.post("/request/decline", authMiddleware, async (req: AuthRequest, res) => {
  const { requestId } = req.body;
  const currentUserId = req.userId!;

  if (!requestId) return res.status(400).json({ error: "Request ID required" });

  try {
    await db
      .delete(friendRequests)
      .where(
        and(
          eq(friendRequests.id, requestId),
          or(eq(friendRequests.receiverId, currentUserId), eq(friendRequests.senderId, currentUserId))
        )
      );

    return res.json({ message: "Friend request declined/cancelled" });
  } catch (err) {
    return res.status(500).json({ error: "Failed to decline request" });
  }
});

// Unfriend API
router.post("/unfriend", authMiddleware, async (req: AuthRequest, res) => {
  const { friendId } = req.body;
  const currentUserId = req.userId!;

  if (!friendId) return res.status(400).json({ error: "Friend ID required" });

  try {
    await db
      .delete(friendships)
      .where(
        or(
          and(eq(friendships.userId1, currentUserId), eq(friendships.userId2, friendId)),
          and(eq(friendships.userId1, friendId), eq(friendships.userId2, currentUserId))
        )
      );

    await db
      .delete(messages)
      .where(
        or(
          and(eq(messages.senderId, currentUserId), eq(messages.receiverId, friendId)),
          and(eq(messages.senderId, friendId), eq(messages.receiverId, currentUserId))
        )
      );

    const friendSocketId = userSockets.get(friendId);
    const selfSocketId = userSockets.get(currentUserId);

    if (friendSocketId) io.to(friendSocketId).emit("unfriended", { friendId: currentUserId });
    if (selfSocketId) io.to(selfSocketId).emit("unfriended", { friendId });

    return res.json({ message: "Successfully unfriended" });
  } catch (err) {
    return res.status(500).json({ error: "Unfriend failed" });
  }
});

// List Friends with Presence, Last Message and Unread Counts
router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  const currentUserId = req.userId!;
  try {
    const friendsList = await db
      .select({
        id: users.id,
        username: users.username,
        avatarBg: users.avatarBg,
      })
      .from(friendships)
      .innerJoin(
        users,
        or(
          and(eq(friendships.userId1, currentUserId), eq(friendships.userId2, users.id)),
          and(eq(friendships.userId2, currentUserId), eq(friendships.userId1, users.id))
        )
      );

    const friendsWithPresence = await Promise.all(
      friendsList.map(async (friend) => {
        const isOnline = (await redisClient.get(`user:online:${friend.id}`)) === "true";
        const lastSeen = await redisClient.get(`user:last_seen:${friend.id}`);

        const [lastMsg] = await db
          .select({
            id: messages.id,
            senderId: messages.senderId,
            content: messages.content,
            createdAt: messages.createdAt,
          })
          .from(messages)
          .where(
            or(
              and(eq(messages.senderId, currentUserId), eq(messages.receiverId, friend.id)),
              and(eq(messages.senderId, friend.id), eq(messages.receiverId, currentUserId))
            )
          )
          .orderBy(desc(messages.createdAt))
          .limit(1);

        const [unreadRow] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(messages)
          .where(
            and(
              eq(messages.senderId, friend.id),
              eq(messages.receiverId, currentUserId),
              eq(messages.isRead, false)
            )
          );

        return {
          ...friend,
          isOnline,
          lastSeen: lastSeen ? parseInt(lastSeen) : null,
          lastMessage: lastMsg || null,
          unreadCount: unreadRow?.count || 0,
        };
      })
    );

    return res.json(friendsWithPresence);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch friends" });
  }
});

// List Pending Requests
router.get("/requests/pending", authMiddleware, async (req: AuthRequest, res) => {
  const currentUserId = req.userId!;
  try {
    const pendingReceived = await db
      .select({
        id: friendRequests.id,
        sender: {
          id: users.id,
          username: users.username,
          avatarBg: users.avatarBg,
        },
      })
      .from(friendRequests)
      .innerJoin(users, eq(friendRequests.senderId, users.id))
      .where(and(eq(friendRequests.receiverId, currentUserId), eq(friendRequests.status, "pending")));

    return res.json(pendingReceived);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch pending requests" });
  }
});

export default router;
