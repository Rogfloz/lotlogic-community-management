import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sitesTable, residentsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/sites", async (req, res) => {
  const parkId = req.query.parkId ? Number(req.query.parkId) : undefined;

  const rows = await db
    .select({
      id: sitesTable.id,
      parkId: sitesTable.parkId,
      siteNumber: sitesTable.siteNumber,
      status: sitesTable.status,
      monthlyRent: sitesTable.monthlyRent,
      lastInspectionDate: sitesTable.lastInspectionDate,
      notes: sitesTable.notes,
      createdAt: sitesTable.createdAt,
      residentId: residentsTable.id,
      residentFirstName: residentsTable.firstName,
      residentLastName: residentsTable.lastName,
    })
    .from(sitesTable)
    .leftJoin(residentsTable, and(eq(residentsTable.siteId, sitesTable.id), eq(residentsTable.status, "active")))
    .where(parkId ? eq(sitesTable.parkId, parkId) : sql`1=1`)
    .orderBy(sitesTable.siteNumber);

  const result = rows.map(r => ({
    id: r.id,
    parkId: r.parkId,
    siteNumber: r.siteNumber,
    status: r.status,
    monthlyRent: Number(r.monthlyRent),
    lastInspectionDate: r.lastInspectionDate,
    notes: r.notes,
    createdAt: r.createdAt,
    residentId: r.residentId ?? null,
    residentName: r.residentFirstName ? `${r.residentFirstName} ${r.residentLastName}` : null,
  }));

  res.json(result);
});

router.get("/sites/:id", async (req, res) => {
  const id = Number(req.params.id);
  const rows = await db
    .select({
      id: sitesTable.id,
      parkId: sitesTable.parkId,
      siteNumber: sitesTable.siteNumber,
      status: sitesTable.status,
      monthlyRent: sitesTable.monthlyRent,
      lastInspectionDate: sitesTable.lastInspectionDate,
      notes: sitesTable.notes,
      createdAt: sitesTable.createdAt,
      residentId: residentsTable.id,
      residentFirstName: residentsTable.firstName,
      residentLastName: residentsTable.lastName,
    })
    .from(sitesTable)
    .leftJoin(residentsTable, and(eq(residentsTable.siteId, sitesTable.id), eq(residentsTable.status, "active")))
    .where(eq(sitesTable.id, id));

  if (!rows.length) return res.status(404).json({ error: "Not found" });
  const r = rows[0];
  res.json({
    id: r.id,
    parkId: r.parkId,
    siteNumber: r.siteNumber,
    status: r.status,
    monthlyRent: Number(r.monthlyRent),
    lastInspectionDate: r.lastInspectionDate,
    notes: r.notes,
    createdAt: r.createdAt,
    residentId: r.residentId ?? null,
    residentName: r.residentFirstName ? `${r.residentFirstName} ${r.residentLastName}` : null,
  });
});

export default router;
