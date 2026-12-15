import { Router } from "express";

import { db } from "../db";
import { seedCategories } from "../db/seed";
import { categories } from "../db/schema";
import { currentUser } from "../lib/auth";
import { parse, route } from "../lib/http";
import { serializeCategory } from "../lib/serialize";
import { createCategorySchema } from "../lib/validation";

export const categoriesRouter = Router();

// Seed automatically per account: a fresh user always has a usable palette.
categoriesRouter.get(
  "/",
  route(async (req, res) => {
    const rows = await seedCategories(currentUser(req).id);
    res.json(rows.map(serializeCategory));
  }),
);

categoriesRouter.post(
  "/",
  route(async (req, res) => {
    const input = parse(createCategorySchema, req.body);
    const [row] = await db
      .insert(categories)
      .values({ ...input, userId: currentUser(req).id })
      .onConflictDoNothing({
        target: [categories.userId, categories.name],
      })
      .returning();

    if (!row) {
      res.status(409).json({ error: "A category with that name already exists" });
      return;
    }

    res.status(201).json(serializeCategory(row));
  }),
);
