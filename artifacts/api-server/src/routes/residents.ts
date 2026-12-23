import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { residentsTable, sitesTable, parksTable } from "@workspace/db";
import { CreateResidentBody, UpdateResidentBody } from "@workspace/api-zod";
import { eq, sql, ilike } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

router.get("/residents", async (req, res) => {
  const parkId = req.query.parkId ? Number(req.query.parkId) : undefined;
  const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;

  let query = db.select().from(residentsTable);
  if (parkId) {
    const rows = await db.select().from(residentsTable).where(eq(residentsTable.parkId, parkId));
    return res.json(rows);
  }
  if (siteId) {
    const rows = await db.select().from(residentsTable).where(eq(residentsTable.siteId, siteId));
    return res.json(rows);
  }
  const rows = await query;
  res.json(rows);
});

router.post("/residents", async (req, res) => {
  const body = CreateResidentBody.parse(req.body);
  const [resident] = await db.insert(residentsTable).values({
    siteId: body.siteId,
    parkId: body.parkId,
    firstName: body.firstName,
    lastName: body.lastName,
    phone: body.phone,
    email: body.email ?? null,
    moveInDate: body.moveInDate ? new Date(body.moveInDate) : new Date(),
    notes: body.notes ?? null,
    status: "pending_orientation",
    orientationComplete: false,
  }).returning();

  await db.update(sitesTable).set({ status: "occupied" }).where(eq(sitesTable.id, body.siteId));

  res.status(201).json(resident);
});

router.get("/residents/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [resident] = await db.select().from(residentsTable).where(eq(residentsTable.id, id));
  if (!resident) return res.status(404).json({ error: "Not found" });
  res.json(resident);
});

// ─── Bulk CSV Import ────────────────────────────────────────────────────────
const ImportRowSchema = z.object({
  parkName:    z.string().min(1),
  siteNumber:  z.string().min(1),
  firstName:   z.string().min(1),
  lastName:    z.string().min(1),
  phone:       z.string().min(1),
  email:       z.string().optional().nullable(),
  moveInDate:  z.string().optional().nullable(),
  notes:       z.string().optional().nullable(),
});

router.post("/residents/import", async (req, res) => {
  const { rows } = req.body as { rows: unknown[] };
  if (!Array.isArray(rows)) return res.status(400).json({ error: "rows must be an array" });

  const allParks = await db.select().from(parksTable);
  const allSites = await db.select().from(sitesTable);

  const results = { created: 0, skipped: 0, errors: [] as { row: number; reason: string }[] };

  for (let i = 0; i < rows.length; i++) {
    const parse = ImportRowSchema.safeParse(rows[i]);
    if (!parse.success) {
      results.errors.push({ row: i + 1, reason: parse.error.errors.map(e => e.message).join(", ") });
      results.skipped++;
      continue;
    }
    const row = parse.data;

    // Find park by partial name match (case-insensitive)
    const park = allParks.find(p =>
      p.name.toLowerCase().includes(row.parkName.toLowerCase()) ||
      row.parkName.toLowerCase().includes(p.name.toLowerCase().split(" ")[0])
    );
    if (!park) {
      results.errors.push({ row: i + 1, reason: `Park not found: "${row.parkName}"` });
      results.skipped++;
      continue;
    }

    // Find site by number within park
    const site = allSites.find(s =>
      s.parkId === park.id &&
      s.siteNumber.toString() === row.siteNumber.toString().replace(/^0+/, "") ||
      s.siteNumber.toString() === row.siteNumber.toString()
    );
    if (!site) {
      results.errors.push({ row: i + 1, reason: `Site ${row.siteNumber} not found in ${park.name}` });
      results.skipped++;
      continue;
    }

    try {
      let moveInDate: Date;
      try { moveInDate = row.moveInDate ? new Date(row.moveInDate) : new Date(); }
      catch { moveInDate = new Date(); }
      if (isNaN(moveInDate.getTime())) moveInDate = new Date();

      await db.insert(residentsTable).values({
        siteId: site.id,
        parkId: park.id,
        firstName: row.firstName.trim(),
        lastName: row.lastName.trim(),
        phone: row.phone.trim(),
        email: row.email?.trim() || null,
        moveInDate,
        notes: row.notes?.trim() || null,
        status: "pending_orientation",
        orientationComplete: false,
      });
      await db.update(sitesTable).set({ status: "occupied" }).where(eq(sitesTable.id, site.id));
      results.created++;
    } catch (err: any) {
      results.errors.push({ row: i + 1, reason: err?.message ?? "Insert failed" });
      results.skipped++;
    }
  }

  res.json(results);
});

router.patch("/residents/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = UpdateResidentBody.parse(req.body);
  const updateData: Record<string, unknown> = {};
  if (body.phone !== undefined) updateData.phone = body.phone;
  if (body.email !== undefined) updateData.email = body.email;
  if (body.status !== undefined) updateData.status = body.status;
  if (body.orientationComplete !== undefined) updateData.orientationComplete = body.orientationComplete;
  if (body.rulesSignedAt !== undefined) updateData.rulesSignedAt = body.rulesSignedAt ? new Date(body.rulesSignedAt) : null;
  if (body.notes !== undefined) updateData.notes = body.notes;

  const [updated] = await db.update(residentsTable).set(updateData).where(eq(residentsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

export default router;
