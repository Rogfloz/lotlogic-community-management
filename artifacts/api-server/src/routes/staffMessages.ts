import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import { requireAuth } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/staff-messages", requireAuth, async (_req, res) => {
  try {
    const result = await pool.query<{
      id: number; from_user_id: number; from_name: string; body: string; created_at: string;
    }>(
      "SELECT id, from_user_id, from_name, body, created_at FROM staff_messages ORDER BY created_at ASC LIMIT 200"
    );
    res.json(result.rows.map(r => ({
      id: r.id,
      fromUserId: r.from_user_id,
      fromName: r.from_name,
      body: r.body,
      createdAt: r.created_at,
    })));
  } catch (err: any) {
    console.error("[staff-messages GET]", err);
    res.status(500).json({ error: "Failed to load messages" });
  }
});

router.post("/staff-messages", requireAuth, async (req, res) => {
  const { body } = req.body as { body?: string };
  if (!body || !body.trim()) return res.status(400).json({ error: "Message body required" });

  const fromUserId = req.user!.id;
  const fromName = `${req.user!.firstName} ${req.user!.lastName}`.trim();

  try {
    const result = await pool.query<{
      id: number; from_user_id: number; from_name: string; body: string; created_at: string;
    }>(
      "INSERT INTO staff_messages (from_user_id, from_name, body) VALUES ($1, $2, $3) RETURNING *",
      [fromUserId, fromName, body.trim()]
    );
    const r = result.rows[0];
    res.status(201).json({
      id: r.id, fromUserId: r.from_user_id, fromName: r.from_name, body: r.body, createdAt: r.created_at,
    });
  } catch (err: any) {
    console.error("[staff-messages POST]", err);
    res.status(500).json({ error: "Failed to send message" });
  }
});

export default router;
