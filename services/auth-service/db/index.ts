import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

let queryClient: any;

try {
  queryClient = postgres(process.env.DATABASE_URL!);
} catch (error) {
  throw new Error("POSTGRES DB URL NOT FOUND !!! ");
}


export const db = drizzle(queryClient);