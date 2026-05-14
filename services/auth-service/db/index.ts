import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

const queryClient = postgres(
  "postgres://postgres:postgres@postgres:5432/jp-backend"
);

export const db = drizzle(queryClient);