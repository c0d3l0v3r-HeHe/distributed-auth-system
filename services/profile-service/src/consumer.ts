import mongoose from "mongoose";
import { Kafka } from "kafkajs";
import Profile from "../schemas/UserProfile.schema";


// creates the kafka client instance 
const kafka = new Kafka({
  clientId: "profile-service",
  brokers: ["kafka:9092"],
});


// creates the subscriber to the kafka message queue
const consumer = kafka.consumer({
  groupId: "profile-group",
});


// async function to start the profile service 
async function main() {
  try {


    // connect to the mongodb database  
    await mongoose.connect(
      "mongodb://root:root@mongodb:27017/mydb?authSource=admin"
    );
    
    // logs that mongodb is connected
    console.log(
      "[Profile Service] MongoDB connected"
    );


    await consumer.connect();

    // logs that kafka is connected
    console.log(
      "[Profile Service] Kafka connected"
    );

    // subscribes to the kafka message queue
    await consumer.subscribe({
      topic: "jpbackend.public.users",
      fromBeginning: true,
    });

    // logs that the profile service is subscribed to the kafka message queue
    console.log(
      "[Profile Service] Subscribed to topic"
    );


    await consumer.run({
      eachMessage: async ({
        topic: _topic,
        partition: _partition,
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
            // check if the operation is not create operation
            event?.payload?.op !== "c"
          ) {
            return;
          }

          // checks for the user
          const user =
            event?.payload?.after;

          if (!user) {
            return;
          }

          // logs the user that was inserted
          console.log(
            `[CDC EVENT] User Insert -> ${user.email}`
          );
          
          // checks if the profile already exists
          const existing =
            await Profile.findById({
              userId: user.id,
            });

          if (existing) {
            console.log(
              `[SKIP] Profile already exists for user ${user.id}`
            );

            return;
          }

          // create the profile  
          await Profile.create({
            userId: user.id,
            email: user.email,
          });

          // logs the profile that was created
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