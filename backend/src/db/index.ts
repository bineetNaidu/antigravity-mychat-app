import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import * as dotenv from "dotenv";
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://chatuser:chatpassword@localhost:5432/chatdb",
});

export const db = drizzle(pool, { schema });
export { pool };
