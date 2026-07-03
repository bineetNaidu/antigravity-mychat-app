import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";
import { authLimiter } from "../middleware/rateLimiter";
import { authMiddleware, AuthRequest } from "../middleware/auth";

const router = Router();

const GRADIENTS = [
  "linear-gradient(135deg, #3B82F6, #1D4ED8)", // blue-500 to blue-700
  "linear-gradient(135deg, #EC4899, #BE185D)", // pink-500 to pink-700
  "linear-gradient(135deg, #10B981, #047857)", // emerald-500 to emerald-700
  "linear-gradient(135deg, #F59E0B, #B45309)", // amber-500 to amber-700
  "linear-gradient(135deg, #14B8A6, #0F766E)", // teal-500 to teal-700
  "linear-gradient(135deg, #8B5CF6, #7C3AED)", // purple-500 to violet-600
  "linear-gradient(135deg, #06B6D4, #0891B2)", // cyan-500 to cyan-600
];

// Register
router.post("/register", authLimiter, async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required" });
  }

  try {
    const existing = await db.select().from(users).where(eq(users.username, username));
    if (existing.length > 0) {
      return res.status(400).json({ error: "Username already taken" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarBg = GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)];

    const [newUser] = await db
      .insert(users)
      .values({
        username,
        passwordHash,
        avatarBg,
      })
      .returning();

    const token = jwt.sign(
      { userId: newUser.id, username: newUser.username },
      process.env.JWT_SECRET || "supersecretchatkey123!",
      { expiresIn: "7d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: "strict",
    });

    return res.status(201).json({
      id: newUser.id,
      username: newUser.username,
      avatarBg: newUser.avatarBg,
      token,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Registration failed" });
  }
});

// Login
router.post("/login", authLimiter, async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required" });
  }

  try {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET || "supersecretchatkey123!",
      { expiresIn: "7d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "strict",
    });

    return res.json({
      id: user.id,
      username: user.username,
      avatarBg: user.avatarBg,
      token,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Login failed" });
  }
});

// Get self info
router.get("/me", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.userId!));
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.json({
      id: user.id,
      username: user.username,
      avatarBg: user.avatarBg,
    });
  } catch (err) {
    return res.status(500).json({ error: "Auth verification failed" });
  }
});

// Logout
router.post("/logout", (req, res) => {
  res.clearCookie("token");
  return res.json({ message: "Logged out successfully" });
});

export default router;
