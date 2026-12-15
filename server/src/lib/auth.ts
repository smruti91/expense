import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

import type { CookieOptions, NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import { ApiError } from "./http";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

type AuthedRequest = Request & { authUser?: AuthUser };

const secret = process.env.JWT_SECRET;
if (!secret && process.env.NODE_ENV === "production") {
  throw new Error("JWT_SECRET must be set in production");
}
const JWT_SECRET = secret ?? "local-development-only-secret-change-me";
const SESSION_COOKIE = "expense_session";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SEVEN_DAYS_MS,
};

/** Scrypt with a random per-user salt — no native dependencies required. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  return expected.length === derived.length && timingSafeEqual(derived, expected);
}

export function signSession(user: AuthUser): string {
  return jwt.sign(
    { sub: user.id, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
}

export function verifySession(token: string): AuthUser | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload;
    if (!payload.sub) return null;
    return {
      id: Number(payload.sub),
      name: String(payload.name ?? ""),
      email: String(payload.email ?? ""),
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions);
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = (req as Request & { cookies?: Record<string, string> }).cookies?.[
    SESSION_COOKIE
  ];
  const user = token ? verifySession(token) : null;

  if (!user) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  (req as AuthedRequest).authUser = user;
  next();
}

/** Safe accessor used by every data route to scope queries to the caller. */
export function currentUser(req: Request): AuthUser {
  const user = (req as AuthedRequest).authUser;
  if (!user) throw new ApiError(401, "Authentication required");
  return user;
}
