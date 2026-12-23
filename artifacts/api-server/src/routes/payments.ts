import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { paymentsTable, sitesTable } from "@workspace/db";
import { CreatePaymentBody, UpdatePaymentBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const withSiteInfo = () =>
  db
    .select({
      id: paymentsTable.id,
      siteId: paymentsTable.siteId,
      siteNumber: sitesTable.siteNumber,
      residentId: paymentsTable.residentId,
      type: paymentsTable.type,
      amount: paymentsTable.amount,
      status: paymentsTable.status,
      dueDate: paymentsTable.dueDate,
      paidAt: paymentsTable.paidAt,
      notes: paymentsTable.notes,
      createdAt: paymentsTable.createdAt,
    })
    .from(paymentsTable)
    .innerJoin(sitesTable, eq(paymentsTable.siteId, sitesTable.id));

router.get("/payments", async (req, res) => {
  const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;
  const status = req.query.status as string | undefined;

  let query = withSiteInfo();
  if (siteId) query = query.where(eq(paymentsTable.siteId, siteId)) as typeof query;
  else if (status) query = query.where(eq(paymentsTable.status, status)) as typeof query;

  const rows = await query.orderBy(paymentsTable.dueDate);
  res.json(rows.map(r => ({ ...r, amount: Number(r.amount) })));
});

router.post("/payments", async (req, res) => {
  const body = CreatePaymentBody.parse(req.body);
  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, body.siteId));
  if (!site) return res.status(400).json({ error: "Site not found" });

  const [payment] = await db.insert(paymentsTable).values({
    siteId: body.siteId,
    residentId: body.residentId,
    type: body.type,
    amount: String(body.amount),
    status: "pending",
    dueDate: new Date(body.dueDate),
    notes: body.notes ?? null,
  }).returning();

  res.status(201).json({ ...payment, siteNumber: site.siteNumber, amount: Number(payment.amount) });
});

router.patch("/payments/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdatePaymentBody.parse(req.body);
  const updateData: Record<string, unknown> = {};
  if (body.status !== undefined) updateData.status = body.status;
  if (body.paidAt !== undefined) updateData.paidAt = body.paidAt ? new Date(body.paidAt) : null;
  if (body.notes !== undefined) updateData.notes = body.notes;

  const [updated] = await db.update(paymentsTable).set(updateData).where(eq(paymentsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Not found" });

  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, updated.siteId));
  res.json({ ...updated, siteNumber: site?.siteNumber ?? "", amount: Number(updated.amount) });
});

export default router;
