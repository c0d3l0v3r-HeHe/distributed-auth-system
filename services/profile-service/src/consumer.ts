import mongoose from "mongoose";
import { Kafka } from "kafkajs";
import express, { type Request, type Response } from "express";

import Profile from "../schemas/UserProfile.schema";
import {
  register,
  startMetricsCollection,
} from "../utils/cpu_metrics";

// ─── Kafka ────────────────────────────────────────────────────────────────────

// creates the kafka client instance
const kafka = new Kafka({
  clientId: "profile-service",
  brokers: ["kafka:9092"],
});

// creates the subscriber to the kafka message queue
const consumer = kafka.consumer({
  groupId: "profile-group",
});

// ─── HTTP server (metrics + profile lookup) ───────────────────────────────────

const app = express();
app.use(express.json());

// expose prometheus metrics
app.get("/metrics", async (_req: Request, res: Response) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

// fetch a profile by email
app.get("/profile/:email", async (req: Request, res: Response) => {
  try {
    const email = req.params.email;

    const profile = await Profile.findOne({ email });

    if (!profile) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }

    res.json(profile);
  } catch (err) {
    console.error("[ERROR] Failed to fetch profile", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(25002, () => {
  console.log("[Profile Service] HTTP server running on port 25002");
});

startMetricsCollection();

// ─── Kafka consumer ───────────────────────────────────────────────────────────

// async function to start the profile service
async function main() {
  try {

    // connect to the mongodb database
    await mongoose.connect(
      "mongodb://root:root@mongodb:27017/mydb?authSource=admin"
    );

    console.log("[Profile Service] MongoDB connected");

    await consumer.connect();

    console.log("[Profile Service] Kafka connected");

    // subscribes to the kafka topic (CDC events from postgres users table)
    await consumer.subscribe({
      topic: "jpbackend.public.users",
      fromBeginning: true,
    });

    console.log("[Profile Service] Subscribed to topic");

    await consumer.run({
      eachMessage: async ({
        topic: _topic,
        partition: _partition,
        message,
      }) => {
        try {
          if (!message.value) return;

          const event = JSON.parse(message.value.toString());

          // only handle insert (create) operations
          if (event?.payload?.op !== "c") return;

          const user = event?.payload?.after;

          if (!user) return;

          console.log(`[CDC EVENT] User Insert -> ${user.email}`);

          // checks if the profile already exists
          const existing = await Profile.findOne({ userId: user.id });

          if (existing) {
            console.log(`[SKIP] Profile already exists for user ${user.id}`);
            return;
          }

          // create the profile
          await Profile.create({
            userId: user.id,
            email: user.email,
          });

          console.log(`[SUCCESS] Profile created for user ${user.id}`);
        } catch (err) {
          console.error("[ERROR] Failed to process message", err);
        }
      },
    });
  } catch (err) {
    console.error("[FATAL] Profile service startup failed", err);
    process.exit(1);
  }
}

main();

process.on("SIGINT", async () => {
  console.log("\n[Profile Service] Shutting down...");
  await consumer.disconnect();
  await mongoose.disconnect();
  process.exit(0);
});
