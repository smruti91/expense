import fs from "node:fs";
import path from "node:path";

import { localClient } from "./index";

/** Applies generated Drizzle migrations to the embedded PGlite database. */
export async function setupLocalDb(): Promise<void> {
  if (!localClient) return;

  const alreadyInitialised = await localClient.query<{ exists: boolean }>(
    "select exists (select 1 from information_schema.tables where table_name = 'users') as exists",
  );
  if (alreadyInitialised.rows[0]?.exists) return;

  const migrationsDir = path.resolve(__dirname, "../../drizzle");
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(
      "No migrations found. Run `npm run db:generate` before using local DB mode.",
    );
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const migration = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    for (const statement of migration.split("--> statement-breakpoint")) {
      if (statement.trim()) await localClient.exec(statement);
    }
  }
}

if (require.main === module) {
  void setupLocalDb()
    .then(() => {
      console.log("Local database ready.");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Local database setup failed:", error);
      process.exit(1);
    });
}
