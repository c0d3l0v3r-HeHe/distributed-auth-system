import mongoose from "mongoose";
import { Kafka } from "kafkajs";


const kafka = new Kafka({
  clientId: "profile-service",
  brokers: ["kafka:9092"],
});

const consumer = kafka.consumer({
  groupId: "profile-group",
});


const profileSchema = new mongoose.Schema(
  {
    userId: {
      type: Number,
      required: true,
      unique: true,
    },

    email: {
      type: String,
      required: true,
    },

    bio: {
      type: String,
      default: "",
    },

    avatar: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Profile = mongoose.model(
  "Profile",
  profileSchema
);



async function main() {
  try {


    await mongoose.connect(
      "mongodb://root:root@mongodb:27017/mydb?authSource=admin"
    );

    console.log(
      "[Profile Service] MongoDB connected"
    );


    await consumer.connect();

    console.log(
      "[Profile Service] Kafka connected"
    );

    await consumer.subscribe({
      topic: "jpbackend.public.users",
      fromBeginning: true,
    });

    console.log(
      "[Profile Service] Subscribed to topic"
    );


    await consumer.run({
      eachMessage: async ({
        topic,
        partition,
        message,
      }) => {
        try {
          if (!message.value) {
            return;
          }

          const raw =
            message.value.toString();

          const event = JSON.parse(raw);


          if (
            event?.payload?.op !== "c"
          ) {
            return;
          }

          const user =
            event?.payload?.after;

          if (!user) {
            return;
          }

          console.log(
            `[CDC EVENT] User Insert -> ${user.email}`
          );

          const existing =
            await Profile.findOne({
              userId: user.id,
            });

          if (existing) {
            console.log(
              `[SKIP] Profile already exists for user ${user.id}`
            );

            return;
          }

    
          await Profile.create({
            userId: user.id,
            email: user.email,
          });

          console.log(
            `[SUCCESS] Profile created for user ${user.id}`
          );
        } catch (err) {
          console.error(
            "[ERROR] Failed to process message"
          );

          console.error(err);
        }
      },
    });
  } catch (err) {
    console.error(
      "[FATAL] Profile service startup failed"
    );

    console.error(err);

    process.exit(1);
  }
}

main();

process.on("SIGINT", async () => {
  console.log(
    "\n[Profile Service] Shutting down..."
  );

  await consumer.disconnect();

  await mongoose.disconnect();

  process.exit(0);
});