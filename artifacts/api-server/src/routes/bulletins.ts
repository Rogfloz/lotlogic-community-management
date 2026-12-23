import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { bulletinsTable, sitesTable } from "@workspace/db";
import { CreateBulletinBody, UpdateBulletinBody } from "@workspace/api-zod";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/bulletins", async (_req, res) => {
  const rows = await db
    .select({
      id: bulletinsTable.id,
      siteId: bulletinsTable.siteId,
      siteNumber: sitesTable.siteNumber,
      title: bulletinsTable.title,
      body: bulletinsTable.body,
      category: bulletinsTable.category,
      status: bulletinsTable.status,
      createdAt: bulletinsTable.createdAt,
    })
    .from(bulletinsTable)
    .leftJoin(sitesTable, eq(bulletinsTable.siteId, sitesTable.id))
    .orderBy(bulletinsTable.createdAt);

  res.json(rows.map(r => ({ ...r, siteNumber: r.siteNumber ?? null })));
});

router.post("/bulletins", async (req, res) => {
  const body = CreateBulletinBody.parse(req.body);
  const [bulletin] = await db.insert(bulletinsTable).values({
    siteId: body.siteId ?? null,
    title: body.title,
    body: body.body,
    category: body.category,
    status: "pending",
  }).returning();
  res.status(201).json({ ...bulletin, siteNumber: null });
});

router.patch("/bulletins/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateBulletinBody.parse(req.body);
  const [updated] = await db.update(bulletinsTable)
    .set({ status: body.status })
    .where(eq(bulletinsTable.id, id))
    .returning();
  if (!updated) return res.status(404).json({ error: "Not found" });

  let siteNumber: string | null = null;
  if (updated.siteId) {
    const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, updated.siteId));
    siteNumber = site?.siteNumber ?? null;
  }
  res.json({ ...updated, siteNumber });
});

router.delete("/bulletins/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(bulletinsTable).where(eq(bulletinsTable.id, id));
  res.status(204).send();
});

export default router;
