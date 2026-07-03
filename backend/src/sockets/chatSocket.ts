import { Server, Socket } from "socket.io";
import { eq, or, and } from "drizzle-orm";
import { db } from "../db";
import { friendships, users } from "../db/schema";
import { redisClient } from "../db/redis";

export function registerSocketHandlers(io: Server, userSockets: Map<string, string>) {
  io.on("connection", async (socket: Socket) => {
    const userId = socket.handshake.auth.userId;
    if (userId) {
      userSockets.set(userId, socket.id);
      console.log(`User connected: ${userId} (Socket: ${socket.id})`);

      try {
        await redisClient.set(`user:online:${userId}`, "true");

        // Notify friends user is online
        const userFriends = await db
          .select({ id: users.id })
          .from(friendships)
          .innerJoin(
            users,
            or(
              and(eq(friendships.userId1, userId), eq(friendships.userId2, users.id)),
              and(eq(friendships.userId2, userId), eq(friendships.userId1, users.id))
            )
          );

        userFriends.forEach((friend) => {
          const friendSocketId = userSockets.get(friend.id);
          if (friendSocketId) {
            io.to(friendSocketId).emit("presence_change", {
              userId,
              isOnline: true,
              lastSeen: null,
            });
          }
        });
      } catch (err) {
        console.error("Redis presence error:", err);
      }
    }

    // Join room
    socket.on("join_chat", (roomName: string) => {
      socket.join(roomName);
    });

    // Typing start
    socket.on("typing_start", ({ receiverId }) => {
      const receiverSocketId = userSockets.get(receiverId);
      if (receiverSocketId && userId) {
        io.to(receiverSocketId).emit("typing_start", { senderId: userId });
      }
    });

    // Typing stop
    socket.on("typing_stop", ({ receiverId }) => {
      const receiverSocketId = userSockets.get(receiverId);
      if (receiverSocketId && userId) {
        io.to(receiverSocketId).emit("typing_stop", { senderId: userId });
      }
    });

    // Disconnect
    socket.on("disconnect", async () => {
      if (userId) {
        userSockets.delete(userId);
        console.log(`User disconnected: ${userId}`);

        const now = Date.now();
        try {
          await redisClient.set(`user:online:${userId}`, "false");
          await redisClient.set(`user:last_seen:${userId}`, now.toString());

          // Find friends to broadcast offline status
          const userFriends = await db
            .select({ id: users.id })
            .from(friendships)
            .innerJoin(
              users,
              or(
                and(eq(friendships.userId1, userId), eq(friendships.userId2, users.id)),
                and(eq(friendships.userId2, userId), eq(friendships.userId1, users.id))
              )
            );

          userFriends.forEach((friend) => {
            const friendSocketId = userSockets.get(friend.id);
            if (friendSocketId) {
              io.to(friendSocketId).emit("presence_change", {
                userId,
                isOnline: false,
                lastSeen: now,
              });
            }
          });
        } catch (err) {
          console.error("Redis disconnect error:", err);
        }
      }
    });
  });
}
