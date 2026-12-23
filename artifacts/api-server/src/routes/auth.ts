import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { requireAuth } from "../middlewares/authMiddleware";
import { sendPasswordResetEmail } from "../lib/email";

const router: IRouter = Router();

// GET /auth/me
router.get("/auth/me", (req, res) => {
  if (!req.isAuthenticated()) return res.status(401).json({ error: "Unauthorized" });
  res.json(req.user);
});

// POST /auth/login
router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) return res.status(400).json({ error: "Email and password required" });

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));
  if (!user) return res.status(401).json({ error: "Invalid email or password" });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Invalid email or password" });

  await db.update(usersTable).set({ lastLoginAt: new Date() }).where(eq(usersTable.id, user.id));

  const { passwordHash, ...safeUser } = user;
  (req.session as any).user = safeUser;

  res.json({ user: safeUser });
});

// POST /auth/logout
router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

// POST /auth/change-password  (resident changing their temp password)
router.post("/auth/change-password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) return res.status(404).json({ error: "User not found" });

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Current password is incorrect" });

  const newHash = await bcrypt.hash(newPassword, 12);
  await db.update(usersTable)
    .set({ passwordHash: newHash, mustChangePassword: false })
    .where(eq(usersTable.id, user.id));

  const { passwordHash, ...safeUser } = { ...user, passwordHash: newHash, mustChangePassword: false };
  (req.session as any).user = safeUser;

  res.json({ success: true });
});

// POST /auth/forgot-password  (unauthenticated — request a reset link)
router.post("/auth/forgot-password", async (req, res) => {
  const { email } = req.body as { email: string };

  // Always return 200 to prevent user enumeration
  if (!email) return res.json({ success: true });

  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));

    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await db.update(usersTable)
        .set({ resetPasswordToken: tokenHash, resetPasswordExpiresAt: expiresAt })
        .where(eq(usersTable.id, user.id));

      const appUrl = process.env.APP_URL ?? `https://${process.env.REPLIT_DEV_DOMAIN}`;
      const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;

      await sendPasswordResetEmail(user.email, resetUrl);
    }
  } catch (err) {
    console.error("[forgot-password] Error:", err);
  }

  res.json({ success: true });
});

// POST /auth/reset-password  (unauthenticated — consume token and set new password)
router.post("/auth/reset-password", async (req, res) => {
  const { token, newPassword } = req.body as { token: string; newPassword: string };

  if (!token || !newPassword) {
    return res.status(400).json({ error: "Token and new password are required" });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const [user] = await db.select().from(usersTable).where(eq(usersTable.resetPasswordToken, tokenHash));

  if (!user) {
    return res.status(400).json({ error: "This reset link is invalid or has already been used." });
  }

  if (!user.resetPasswordExpiresAt || user.resetPasswordExpiresAt < new Date()) {
    return res.status(400).json({ error: "This reset link has expired. Please request a new one." });
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  await db.update(usersTable)
    .set({ passwordHash: newHash, resetPasswordToken: null, resetPasswordExpiresAt: null })
    .where(eq(usersTable.id, user.id));

  res.json({ success: true });
});

// POST /auth/users  (admin creates a resident account)
router.post("/auth/users", requireAuth, async (req, res) => {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Forbidden" });

  const { email, firstName, lastName, tempPassword, residentId, role } = req.body as {
    email: string; firstName: string; lastName: string; tempPassword: string; residentId?: number; role?: string;
  };

  if (!email || !firstName || !lastName || !tempPassword) {
    return res.status(400).json({ error: "email, firstName, lastName, tempPassword required" });
  }

  const passwordHash = await bcrypt.hash(tempPassword, 12);
  const [user] = await db.insert(usersTable).values({
    email: email.toLowerCase().trim(),
    passwordHash,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    role: role ?? "resident",
    residentId: residentId ?? null,
    mustChangePassword: true,
  }).returning();

  const { passwordHash: _ph, ...safeUser } = user;
  res.status(201).json(safeUser);
});

// GET /auth/users  (admin lists all user accounts)
router.get("/auth/users", requireAuth, async (req, res) => {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  const users = await db.select({
    id: usersTable.id,
    email: usersTable.email,
    firstName: usersTable.firstName,
    lastName: usersTable.lastName,
    role: usersTable.role,
    residentId: usersTable.residentId,
    mustChangePassword: usersTable.mustChangePassword,
    lastLoginAt: usersTable.lastLoginAt,
    createdAt: usersTable.createdAt,
  }).from(usersTable);
  res.json(users);
});

// DELETE /auth/users/:id  (admin removes an account)
router.delete("/auth/users/:id", requireAuth, async (req, res) => {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: "Cannot delete your own account" });
  await db.delete(usersTable).where(eq(usersTable.id, Number(req.params.id)));
  res.json({ success: true });
});

export default router;
