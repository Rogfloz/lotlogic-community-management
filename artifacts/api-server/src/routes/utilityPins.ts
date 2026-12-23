import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { utilityPinsTable } from "@workspace/db";
import { CreateUtilityPinBody, UpdateUtilityPinBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/utility-pins", async (req, res) => {
  const parkId = req.query.parkId ? Number(req.query.parkId) : undefined;
  const type = req.query.type as string | undefined;

  let query = db.select().from(utilityPinsTable);
  if (parkId) query = query.where(eq(utilityPinsTable.parkId, parkId)) as typeof query;
  else if (type) query = query.where(eq(utilityPinsTable.type, type)) as typeof query;

  const rows = await query.orderBy(utilityPinsTable.createdAt);
  res.json(rows);
});

router.post("/utility-pins", async (req, res) => {
  const body = CreateUtilityPinBody.parse(req.body);
  const [pin] = await db.insert(utilityPinsTable).values({
    parkId: body.parkId,
    type: body.type,
    label: body.label,
    description: body.description ?? null,
    latitude: body.latitude,
    longitude: body.longitude,
    photoUrl: body.photoUrl ?? null,
  }).returning();
  res.status(201).json(pin);
});

router.patch("/utility-pins/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateUtilityPinBody.parse(req.body);
  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.label !== undefined) updateData.label = body.label;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.latitude !== undefined) updateData.latitude = body.latitude;
  if (body.longitude !== undefined) updateData.longitude = body.longitude;
  if (body.photoUrl !== undefined) updateData.photoUrl = body.photoUrl;

  const [updated] = await db.update(utilityPinsTable).set(updateData).where(eq(utilityPinsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

router.delete("/utility-pins/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(utilityPinsTable).where(eq(utilityPinsTable.id, id));
  res.status(204).send();
});

export default router;
