import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { messagesTable, sitesTable } from "@workspace/db";
import { SendMessageBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/messages", async (req, res) => {
  const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;

  const rows = await db
    .select({
      id: messagesTable.id,
      siteId: messagesTable.siteId,
      siteNumber: sitesTable.siteNumber,
      subject: messagesTable.subject,
      body: messagesTable.body,
      direction: messagesTable.direction,
      isRead: messagesTable.isRead,
      createdAt: messagesTable.createdAt,
    })
    .from(messagesTable)
    .innerJoin(sitesTable, eq(messagesTable.siteId, sitesTable.id))
    .where(siteId ? eq(messagesTable.siteId, siteId) : undefined)
    .orderBy(messagesTable.createdAt);

  res.json(rows);
});

router.post("/messages", async (req, res) => {
  const body = SendMessageBody.parse(req.body);
  const [msg] = await db.insert(messagesTable).values({
    siteId: body.siteId,
    subject: body.subject,
    body: body.body,
    direction: body.direction,
  }).returning();

  const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, body.siteId));
  res.status(201).json({ ...msg, siteNumber: site?.siteNumber ?? "" });
});

export default router;
