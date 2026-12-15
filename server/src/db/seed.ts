import "dotenv/config";

import { asc, eq } from "drizzle-orm";

import { DEFAULT_CATEGORIES } from "../data/defaultCategories";
import { db } from "./index";
import { categories, users, type Category } from "./schema";

/** Ensures a given account has the default category palette. */
export async function seedCategories(userId: number): Promise<Category[]> {
  const existing = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.userId, userId));

  if (existing.length === 0) {
    await db
      .insert(categories)
      .values(DEFAULT_CATEGORIES.map((category) => ({ ...category, userId })))
      .onConflictDoNothing();
  }

  return db
    .select()
    .from(categories)
    .where(eq(categories.userId, userId))
    .orderBy(asc(categories.name));
}

if (require.main === module) {
  // Registration seeds automatically; this backfills any pre-existing accounts.
  void (async () => {
    const accounts = await db.select({ id: users.id }).from(users);
    await Promise.all(accounts.map((account) => seedCategories(account.id)));
    console.log(
      `Categories verified for ${accounts.length} account(s). New accounts are seeded on registration.`,
    );
    process.exit(0);
  })().catch((error) => {
    console.error("Failed to seed categories:", error);
    process.exit(1);
  });
}
