import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { announcementsTable } from "@workspace/db";
import { CreateAnnouncementBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/announcements", async (_req, res) => {
  const rows = await db.select().from(announcementsTable).orderBy(announcementsTable.createdAt);
  res.json(rows);
});

router.post("/announcements", async (req, res) => {
  const body = CreateAnnouncementBody.parse(req.body);
  const [announcement] = await db.insert(announcementsTable).values({
    parkId: body.parkId ?? null,
    title: body.title,
    body: body.body,
    priority: body.priority,
  }).returning();
  res.status(201).json(announcement);
});

export default router;
