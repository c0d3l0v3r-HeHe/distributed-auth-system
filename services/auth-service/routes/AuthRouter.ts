import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import { db } from "../db";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";
import redis from "./redis";

const AuthRouter = Router();

interface SignupRequestBody {
  email: string;
  password: string;
  device_ip: string;
}

AuthRouter.post("/signup", async (req, res) => {
  try {

    await redis.set("test", "working");

    const value = await redis.get("test");

    console.log(value);
    
    const { email, password, device_ip } = req.body as SignupRequestBody;

    if (!email || !password) {
      return res.status(400).json({
        error: "Missing fields",
      });
    }

    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.email, email));

    if (existingUser.length > 0) {
      return res.status(409).json({
        error: "User already exists",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const insertedUser = await db
      .insert(users)
      .values({
        email,
        passwordHash,
      })
      .returning();
    const user = insertedUser[0];
    let accessToken: string | null = null;
    let refreshToken: string | null = null;
    let id: number | null = null;
    if (user) {
        id = user.id;
        // access token generation
        accessToken = jwt.sign(
        {
          userId: user.id,
          email: user.email,
        },
        process.env.JWT_SECRET!,
        {
          expiresIn: "15m",
        },
      );

      // refresh token generation
      refreshToken = crypto.randomBytes(64).toString("hex");

      // store refresh token in redis with user id and device ip
      await redis.set(
        `refresh:${refreshToken}`,
        JSON.stringify({
          userId: user.id,
          device_ip,
        }),
        "EX",
        60 * 60 * 24 * 7,
      );
    }


    res.cookie("access_token", accessToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 1000 * 60 * 15,
    });

    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });

    return res.status(201).json({
      success: true,
      user: {
        id: id,
        email: email,
      },
    });
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Signup failed",
    });
  }
});

export default AuthRouter;
