import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import cookieParser from "cookie-parser";
import * as dotenv from "dotenv";

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);

// Export io and userSockets so they can be referenced inside router routes safely
export const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

export const userSockets = new Map<string, string>();

// Import Sockets handler
import { registerSocketHandlers } from "./sockets/chatSocket";
registerSocketHandlers(io, userSockets);

// Import Routers
import authRouter from "./routes/auth";
import friendsRouter from "./routes/friends";
import messagesRouter from "./routes/messages";

// Register Router Middlewares
app.use("/api/auth", authRouter);
app.use("/api/friends", friendsRouter);
app.use("/api/messages", messagesRouter);

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
