import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { parksTable, sitesTable, residentsTable, workOrdersTable, violationsTable, paymentsTable, bulletinsTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/parks", async (_req, res) => {
  const parks = await db.select().from(parksTable);
  const result = await Promise.all(parks.map(async (park) => {
    const totalSites = await db.select({ count: count() }).from(sitesTable).where(eq(sitesTable.parkId, park.id));
    const occupiedSites = await db.select({ count: count() }).from(sitesTable).where(sql`${sitesTable.parkId} = ${park.id} AND ${sitesTable.status} = 'occupied'`);
    return {
      ...park,
      totalSites: totalSites[0].count,
      occupiedSites: occupiedSites[0].count,
    };
  }));
  res.json(result);
});

router.get("/dashboard/stats", async (_req, res) => {
  const parks = await db.select().from(parksTable);
  const parksWithStats = await Promise.all(parks.map(async (park) => {
    const totalSites = await db.select({ count: count() }).from(sitesTable).where(eq(sitesTable.parkId, park.id));
    const occupiedSites = await db.select({ count: count() }).from(sitesTable).where(sql`${sitesTable.parkId} = ${park.id} AND ${sitesTable.status} = 'occupied'`);
    return { ...park, totalSites: Number(totalSites[0].count), occupiedSites: Number(occupiedSites[0].count) };
  }));

  const allSites = await db.select({ count: count() }).from(sitesTable);
  const occupiedCount = await db.select({ count: count() }).from(sitesTable).where(eq(sitesTable.status, "occupied"));
  const openWorkOrders = await db.select({ count: count() }).from(workOrdersTable).where(sql`${workOrdersTable.status} IN ('open', 'in_progress')`);
  const openViolations = await db.select({ count: count() }).from(violationsTable).where(eq(violationsTable.status, "open"));
  const overduePayments = await db.select({ count: count() }).from(paymentsTable).where(eq(paymentsTable.status, "overdue"));
  const pendingBulletins = await db.select({ count: count() }).from(bulletinsTable).where(eq(bulletinsTable.status, "pending"));

  const total = Number(allSites[0].count);
  const occupied = Number(occupiedCount[0].count);
  res.json({
    totalSites: total,
    occupiedSites: occupied,
    vacantSites: total - occupied,
    openWorkOrders: Number(openWorkOrders[0].count),
    openViolations: Number(openViolations[0].count),
    overduePayments: Number(overduePayments[0].count),
    pendingBulletins: Number(pendingBulletins[0].count),
    parks: parksWithStats,
  });
});

export default router;
