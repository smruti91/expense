import { and, eq } from "drizzle-orm";
import { Router } from "express";

import { db } from "../db";
import { events, type NewEvent } from "../db/schema";
import { currentUser } from "../lib/auth";
import { ApiError, parse, route } from "../lib/http";
import { getEventAggregate, getEventAggregates } from "../lib/queries";
import { serializeEvent } from "../lib/serialize";
import {
  createEventSchema,
  idParamSchema,
  updateEventSchema,
} from "../lib/validation";

export const eventsRouter = Router();

eventsRouter.get(
  "/",
  route(async (req, res) => {
    const rows = await getEventAggregates(currentUser(req).id);
    res.json(rows.map(serializeEvent));
  }),
);

eventsRouter.post(
  "/",
  route(async (req, res) => {
    const userId = currentUser(req).id;
    const input = parse(createEventSchema, req.body);

    const values: NewEvent = {
      userId,
      name: input.name,
      description: input.description ?? null,
      totalBudget: input.totalBudget.toFixed(2),
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      status: input.status ?? "active",
      createdAt: new Date(),
    };

    const [created] = await db.insert(events).values(values).returning();
    const aggregate = await getEventAggregate(userId, created!.id);
    res.status(201).json(serializeEvent(aggregate!));
  }),
);

eventsRouter.patch(
  "/:id",
  route(async (req, res) => {
    const userId = currentUser(req).id;
    const { id } = parse(idParamSchema, req.params);
    const input = parse(updateEventSchema, req.body);

    const existing = await db
      .select({ id: events.id })
      .from(events)
      .where(and(eq(events.id, id), eq(events.userId, userId)))
      .limit(1);
    if (!existing.length) throw new ApiError(404, "Event not found");

    const values: Partial<NewEvent> = {};
    if (input.name !== undefined) values.name = input.name;
    if (input.description !== undefined) values.description = input.description;
    if (input.totalBudget !== undefined)
      values.totalBudget = input.totalBudget.toFixed(2);
    if (input.startDate !== undefined) values.startDate = input.startDate;
    if (input.endDate !== undefined) values.endDate = input.endDate;
    if (input.status !== undefined) values.status = input.status;

    await db
      .update(events)
      .set(values)
      .where(and(eq(events.id, id), eq(events.userId, userId)));

    const aggregate = await getEventAggregate(userId, id);
    res.json(serializeEvent(aggregate!));
  }),
);
