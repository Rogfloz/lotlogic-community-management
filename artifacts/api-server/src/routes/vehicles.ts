import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { vehiclesTable } from "@workspace/db";
import { CreateVehicleBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

router.get("/vehicles", async (req, res) => {
  const residentId = req.query.residentId ? Number(req.query.residentId) : undefined;
  const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;
  if (residentId) {
    return res.json(await db.select().from(vehiclesTable).where(eq(vehiclesTable.residentId, residentId)));
  }
  if (siteId) {
    return res.json(await db.select().from(vehiclesTable).where(eq(vehiclesTable.siteId, siteId)));
  }
  res.json(await db.select().from(vehiclesTable));
});

router.post("/vehicles", async (req, res) => {
  const body = CreateVehicleBody.parse(req.body);
  const [vehicle] = await db.insert(vehiclesTable).values(body).returning();
  res.status(201).json(vehicle);
});

const UpdateVehicleBody = z.object({
  make: z.string().optional(), model: z.string().optional(),
  year: z.number().optional(), color: z.string().optional(),
  licensePlate: z.string().optional(), state: z.string().optional(),
});

router.patch("/vehicles/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateVehicleBody.parse(req.body);
  const up: Record<string, unknown> = {};
  if (body.make         !== undefined) up.make         = body.make;
  if (body.model        !== undefined) up.model        = body.model;
  if (body.year         !== undefined) up.year         = body.year;
  if (body.color        !== undefined) up.color        = body.color;
  if (body.licensePlate !== undefined) up.licensePlate = body.licensePlate;
  if (body.state        !== undefined) up.state        = body.state;
  const [updated] = await db.update(vehiclesTable).set(up).where(eq(vehiclesTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

export default router;
