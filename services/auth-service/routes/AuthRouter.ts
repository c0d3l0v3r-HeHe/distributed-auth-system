import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import { db } from "../db";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";
import redis from "./redis";

const AuthRouter = Router();


AuthRouter.post("/signup", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    if (!email || !password) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const existing = await db.select().from(users).where(eq(users.email, email));
    if (existing.length > 0) {
      return res.status(409).json({ error: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [user] = await db.insert(users).values({ email, passwordHash }).returning();

    if (!user) {
      return res.status(500).json({ error: "Signup failed" });
    }

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: "15m" }
    );

    const refreshToken = crypto.randomBytes(64).toString("hex");

    await redis.set(
      `refresh:${refreshToken}`,
      JSON.stringify({ userId: user.id }),
      "EX",
      60 * 60 * 24 * 7
    );

    res.cookie("access_token", accessToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 1000 * 60 * 15 });
    res.cookie("refresh_token", refreshToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 1000 * 60 * 60 * 24 * 7 });

    return res.status(201).json({ success: true, user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Signup failed" });
  }
});

AuthRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    if (!email || !password) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email));

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: "15m" }
    );

    const refreshToken = crypto.randomBytes(64).toString("hex");

    await redis.set(
      `refresh:${refreshToken}`,
      JSON.stringify({ userId: user.id }),
      "EX",
      60 * 60 * 24 * 7
    );

    res.cookie("access_token", accessToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 1000 * 60 * 15 });
    res.cookie("refresh_token", refreshToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 1000 * 60 * 60 * 24 * 7 });

    return res.status(200).json({ success: true, user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Login failed" });
  }
});


AuthRouter.post("/refresh", async (req, res) => {
  try {
    const refreshToken = req.cookies?.refresh_token as string | undefined;

    if (!refreshToken) {
      return res.status(401).json({ error: "No refresh token" });
    }

    const stored = await redis.get(`refresh:${refreshToken}`);
    if (!stored) {
      return res.status(401).json({ error: "Invalid or expired refresh token" });
    }

    const { userId } = JSON.parse(stored) as { userId: number };

    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    // rotate — delete old refresh token, issue a new one
    await redis.del(`refresh:${refreshToken}`);

    const newAccessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: "15m" }
    );

    const newRefreshToken = crypto.randomBytes(64).toString("hex");

    await redis.set(
      `refresh:${newRefreshToken}`,
      JSON.stringify({ userId: user.id }),
      "EX",
      60 * 60 * 24 * 7
    );

    res.cookie("access_token", newAccessToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 1000 * 60 * 15 });
    res.cookie("refresh_token", newRefreshToken, { httpOnly: true, secure: false, sameSite: "lax", maxAge: 1000 * 60 * 60 * 24 * 7 });

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Refresh failed" });
  }
});

AuthRouter.post("/logout", async (req, res) => {
  try {
    const refreshToken = req.cookies?.refresh_token as string | undefined;

    if (refreshToken) {
      await redis.del(`refresh:${refreshToken}`);
    }

    res.clearCookie("access_token");
    res.clearCookie("refresh_token");

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Logout failed" });
  }
});

export default AuthRouter;
