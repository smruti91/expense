import { eq } from "drizzle-orm";
import { Router } from "express";

import { DEFAULT_CATEGORIES } from "../data/defaultCategories";
import { db } from "../db";
import { categories, users } from "../db/schema";
import {
  clearSessionCookie,
  currentUser,
  hashPassword,
  requireAuth,
  setSessionCookie,
  signSession,
  verifyPassword,
  type AuthUser,
} from "../lib/auth";
import { ApiError, parse, route } from "../lib/http";
import { loginSchema, registerSchema } from "../lib/validation";

export const authRouter = Router();

const toAuthUser = (user: {
  id: number;
  name: string;
  email: string;
}): AuthUser => ({ id: user.id, name: user.name, email: user.email });

authRouter.post(
  "/register",
  route(async (req, res) => {
    const input = parse(registerSchema, req.body);

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (existing.length) {
      throw new ApiError(409, "An account with that email already exists");
    }

    const [created] = await db
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        passwordHash: hashPassword(input.password),
      })
      .returning();

    // Each account starts with its own default category palette.
    await db.insert(categories).values(
      DEFAULT_CATEGORIES.map((category) => ({
        ...category,
        userId: created!.id,
      })),
    );

    const user = toAuthUser(created!);
    setSessionCookie(res, signSession(user));
    res.status(201).json({ user });
  }),
);

authRouter.post(
  "/login",
  route(async (req, res) => {
    const input = parse(loginSchema, req.body);
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);

    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      throw new ApiError(401, "Invalid email or password");
    }

    const authUser = toAuthUser(user);
    setSessionCookie(res, signSession(authUser));
    res.json({ user: authUser });
  }),
);

authRouter.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ success: true });
});

authRouter.get(
  "/me",
  requireAuth,
  route(async (req, res) => {
    const session = currentUser(req);
    const [user] = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, session.id))
      .limit(1);

    if (!user) throw new ApiError(401, "Account no longer exists");
    res.json(user);
  }),
);
