import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { violationsTable, sitesTable } from "@workspace/db";
import { CreateViolationBody, UpdateViolationBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const withSiteInfo = () =>
  db
    .select({
      id: violationsTable.id,
      siteId: violationsTable.siteId,
      siteNumber: sitesTable.siteNumber,
      parkId: violationsTable.parkId,
      type: violationsTable.type,
      description: violationsTable.description,
      photoUrl: violationsTable.photoUrl,
      status: violationsTable.status,
      dueDate: violationsTable.dueDate,
      resolvedAt: violationsTable.resolvedAt,
      createdAt: violationsTable.createdAt,
    })
    .from(violationsTable)
    .innerJoin(sitesTable, eq(violationsTable.siteId, sitesTable.id));

router.get("/violations", async (req, res) => {
  const status = req.query.status as string | undefined;
  const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;

  let query = withSiteInfo();
  if (status) query = query.where(eq(violationsTable.status, status)) as typeof query;
  else if (siteId) query = query.where(eq(violationsTable.siteId, siteId)) as typeof query;

  const rows = await query.orderBy(violationsTable.createdAt);
  res.json(rows);
});

router.post("/violations", async (req, res) => {
  const raw = { ...req.body, dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null };
  const body = CreateViolationBody.parse(raw);
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, body.siteId));
  if (!site) return res.status(400).json({ error: "Site not found" });

  const [v] = await db.insert(violationsTable).values({
    siteId: body.siteId,
    parkId: site.parkId,
    type: body.type,
    description: body.description,
    photoUrl: body.photoUrl ?? null,
    dueDate: body.dueDate ? new Date(body.dueDate) : null,
    status: "open",
  }).returning();

  res.status(201).json({ ...v, siteNumber: site.siteNumber });
});

router.patch("/violations/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateViolationBody.parse(req.body);
  const updateData: Record<string, unknown> = {};
  if (body.status !== undefined) updateData.status = body.status;
  if (body.resolvedAt !== undefined) updateData.resolvedAt = body.resolvedAt ? new Date(body.resolvedAt) : null;

  const [updated] = await db.update(violationsTable).set(updateData).where(eq(violationsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Not found" });

  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, updated.siteId));
  res.json({ ...updated, siteNumber: site?.siteNumber ?? "" });
});

export default router;
