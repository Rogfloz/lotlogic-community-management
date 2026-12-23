import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { workOrdersTable, sitesTable, residentsTable } from "@workspace/db";
import { CreateWorkOrderBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

const fullSelect = () =>
  db.select({
    id: workOrdersTable.id,
    siteId: workOrdersTable.siteId,
    siteNumber: sitesTable.siteNumber,
    parkId: workOrdersTable.parkId,
    title: workOrdersTable.title,
    description: workOrdersTable.description,
    category: workOrdersTable.category,
    status: workOrdersTable.status,
    priority: workOrdersTable.priority,
    photoUrl: workOrdersTable.photoUrl,
    completedPhotoUrl: workOrdersTable.completedPhotoUrl,
    assignedTo: workOrdersTable.assignedTo,
    techNotes: workOrdersTable.techNotes,
    closedBy: workOrdersTable.closedBy,
    completedAt: workOrdersTable.completedAt,
    verifiedAt: workOrdersTable.verifiedAt,
    createdAt: workOrdersTable.createdAt,
  })
  .from(workOrdersTable)
  .innerJoin(sitesTable, eq(workOrdersTable.siteId, sitesTable.id));

router.get("/work-orders", async (req, res) => {
  const status = req.query.status as string | undefined;
  const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;
  let query = fullSelect();
  if (status) query = query.where(eq(workOrdersTable.status, status)) as typeof query;
  else if (siteId) query = query.where(eq(workOrdersTable.siteId, siteId)) as typeof query;
  const rows = await query.orderBy(workOrdersTable.createdAt);
  res.json(rows);
});

router.post("/work-orders", async (req, res) => {
  const body = CreateWorkOrderBody.parse(req.body);
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, body.siteId));
  if (!site) return res.status(400).json({ error: "Site not found" });
  const [wo] = await db.insert(workOrdersTable).values({
    siteId: body.siteId,
    parkId: site.parkId,
    title: body.title,
    description: body.description,
    category: body.category,
    priority: body.priority,
    photoUrl: body.photoUrl ?? null,
    assignedTo: body.assignedTo ?? null,
    status: "open",
  }).returning();
  res.status(201).json({ ...wo, siteNumber: site.siteNumber });
});

router.get("/work-orders/:id", async (req, res) => {
  const id = Number(req.params.id);
  const rows = await fullSelect().where(eq(workOrdersTable.id, id));
  if (!rows.length) return res.status(404).json({ error: "Not found" });
  res.json(rows[0]);
});

const UpdateBody = z.object({
  status:             z.string().optional(),
  priority:           z.string().optional(),
  title:              z.string().optional(),
  description:        z.string().optional(),
  category:           z.string().optional(),
  assignedTo:         z.string().nullable().optional(),
  techNotes:          z.string().nullable().optional(),
  photoUrl:           z.string().nullable().optional(),
  completedPhotoUrl:  z.string().nullable().optional(),
  closedBy:           z.string().nullable().optional(),
  completedAt:        z.string().nullable().optional(),
  verifiedAt:         z.string().nullable().optional(),
});

router.patch("/work-orders/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateBody.parse(req.body);
  const up: Record<string, unknown> = {};
  if (body.status           !== undefined) up.status           = body.status;
  if (body.priority         !== undefined) up.priority         = body.priority;
  if (body.title            !== undefined) up.title            = body.title;
  if (body.description      !== undefined) up.description      = body.description;
  if (body.category         !== undefined) up.category         = body.category;
  if (body.assignedTo       !== undefined) up.assignedTo       = body.assignedTo;
  if (body.techNotes        !== undefined) up.techNotes        = body.techNotes;
  if (body.photoUrl         !== undefined) up.photoUrl         = body.photoUrl;
  if (body.completedPhotoUrl!== undefined) up.completedPhotoUrl= body.completedPhotoUrl;
  if (body.closedBy         !== undefined) up.closedBy         = body.closedBy;
  if (body.completedAt      !== undefined) up.completedAt      = body.completedAt ? new Date(body.completedAt) : null;
  if (body.verifiedAt       !== undefined) up.verifiedAt       = body.verifiedAt  ? new Date(body.verifiedAt)  : null;

  const [updated] = await db.update(workOrdersTable).set(up).where(eq(workOrdersTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, updated.siteId));
  res.json({ ...updated, siteNumber: site?.siteNumber ?? "" });
});

export default router;
