import Redis from "ioredis";

let redis: any;

try {
  redis = new Redis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  });
} catch (error) {
  throw new Error("REDIS URL NOT FOUND !!! ");
}

export default redis;