import "dotenv/config";

import { PGlite } from "@electric-sql/pglite";
import { neon } from "@neondatabase/serverless";
import {
  drizzle as drizzleNeon,
  type NeonHttpDatabase,
} from "drizzle-orm/neon-http";
import { drizzle as drizzleLocal } from "drizzle-orm/pglite";

import * as schema from "./schema";

type Database = NeonHttpDatabase<typeof schema>;

/**
 * `USE_LOCAL_DB=true` swaps Neon for an embedded PGlite database — handy for
 * local development and demos. Production always uses Neon over HTTP.
 */
export const isLocalDb = process.env.USE_LOCAL_DB === "true";

let instance: Database;

export const localClient = isLocalDb
  ? new PGlite(process.env.LOCAL_DB_PATH ?? ".local-db")
  : null;

if (localClient) {
  instance = drizzleLocal(localClient, { schema }) as unknown as Database;
} else {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and add your Neon connection string (or set USE_LOCAL_DB=true).",
    );
  }
  instance = drizzleNeon(neon(connectionString), { schema });
}

export const db = instance;

export * from "./schema";
