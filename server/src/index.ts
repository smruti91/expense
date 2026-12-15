import "dotenv/config";

import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { ZodError } from "zod";

import { isLocalDb } from "./db";
import { setupLocalDb } from "./db/localSetup";
import { requireAuth } from "./lib/auth";
import { ApiError } from "./lib/http";
import { authRouter } from "./routes/auth";
import { categoriesRouter } from "./routes/categories";
import { dashboardRouter } from "./routes/dashboard";
import { expensesRouter } from "./routes/expenses";
import { eventsRouter } from "./routes/events";

const app = express();

const allowedOrigins = (process.env.CLIENT_URL ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);

// Everything below this line requires a valid session cookie.
app.use("/api", requireAuth);

app.use("/api/categories", categoriesRouter);
app.use("/api/expenses", expensesRouter);
app.use("/api/events", eventsRouter);
app.use("/api/dashboard", dashboardRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// In production the built client is served by the same process.
const clientDist = path.resolve(__dirname, "../../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      details: error.issues,
    });
    return;
  }

  if (error instanceof ApiError) {
    res.status(error.status).json({
      error: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
    return;
  }

  console.error("Unexpected error:", error);
  res.status(500).json({ error: "Internal server error" });
});

const port = Number(process.env.PORT ?? 4000);

void (async () => {
  if (isLocalDb) await setupLocalDb();
  app.listen(port, () => {
    console.log(`Expense API listening on http://localhost:${port}`);
  });
})().catch((error) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});
