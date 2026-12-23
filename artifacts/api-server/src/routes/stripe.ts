import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { paymentsTable, sitesTable, residentsTable } from "@workspace/db";
import { and, eq, ne } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";
import { getUncachableStripeClient, getStripePublishableKey } from "../lib/stripeClient";

const router: IRouter = Router();

router.get("/stripe/config", async (_req, res) => {
  try {
    const publishableKey = await getStripePublishableKey();
    res.json({ publishableKey });
  } catch (err: any) {
    console.error("[stripe/config]", err);
    res.status(500).json({ error: "Stripe is not configured" });
  }
});

router.post("/stripe/payments/:id/create-intent", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "Invalid payment id" });

    const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, id));
    if (!payment) return res.status(404).json({ error: "Payment not found" });

    if (req.user?.role === "resident" && payment.residentId !== req.user.residentId) {
      return res.status(403).json({ error: "Not your payment" });
    }

    if (payment.status === "paid") {
      return res.status(400).json({ error: "Payment is already paid" });
    }

    const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, payment.siteId));
    const [resident] = payment.residentId
      ? await db.select().from(residentsTable).where(eq(residentsTable.id, payment.residentId))
      : [null as any];

    const amountCents = Math.round(Number(payment.amount) * 100);
    if (!Number.isFinite(amountCents) || amountCents < 50) {
      return res.status(400).json({ error: "Invalid payment amount" });
    }

    const stripe = await getUncachableStripeClient();

    const existingId = (payment.notes ?? "").match(/stripe_pi:(pi_[A-Za-z0-9]+)/)?.[1];
    if (existingId) {
      try {
        const existing = await stripe.paymentIntents.retrieve(existingId);
        if (existing.status === "requires_payment_method" || existing.status === "requires_confirmation") {
          if (existing.amount !== amountCents) {
            const updated = await stripe.paymentIntents.update(existingId, { amount: amountCents });
            return res.json({ clientSecret: updated.client_secret, paymentIntentId: updated.id });
          }
          return res.json({ clientSecret: existing.client_secret, paymentIntentId: existing.id });
        }
        if (existing.status === "succeeded") {
          await markPaymentPaid(payment.id, existing.id);
          return res.status(400).json({ error: "Payment already succeeded", alreadyPaid: true });
        }
      } catch {
        // intent doesn't exist anymore; fall through and create a new one
      }
    }

    const description =
      `${payment.type.replace(/_/g, " ")} — Site ${site?.siteNumber ?? payment.siteId}` +
      (resident ? ` (${resident.firstName} ${resident.lastName})` : "");

    const intent = await stripe.paymentIntents.create(
      {
        amount: amountCents,
        currency: "usd",
        automatic_payment_methods: { enabled: true, allow_redirects: "never" },
        description,
        metadata: {
          payment_id: String(payment.id),
          site_id: String(payment.siteId),
          resident_id: payment.residentId ? String(payment.residentId) : "",
          type: payment.type,
        },
      },
      { idempotencyKey: `lotlogic-payment-${payment.id}-${amountCents}` },
    );

    const noteWithoutOldPi = (payment.notes ?? "").replace(/(?:^|\s)stripe_pi:pi_[A-Za-z0-9]+/g, "").trim();
    const newNotes = `${noteWithoutOldPi} stripe_pi:${intent.id}`.trim();
    await db.update(paymentsTable).set({ notes: newNotes }).where(eq(paymentsTable.id, payment.id));

    res.json({ clientSecret: intent.client_secret, paymentIntentId: intent.id });
  } catch (err: any) {
    console.error("[stripe/create-intent]", err);
    res.status(500).json({ error: err?.message ?? "Failed to create payment intent" });
  }
});

router.post("/stripe/payments/:id/confirm", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const paymentIntentId = String(req.body?.paymentIntentId ?? "");
    if (!Number.isFinite(id) || !paymentIntentId.startsWith("pi_")) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, id));
    if (!payment) return res.status(404).json({ error: "Payment not found" });

    if (req.user?.role === "resident" && payment.residentId !== req.user.residentId) {
      return res.status(403).json({ error: "Not your payment" });
    }

    const stripe = await getUncachableStripeClient();
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (!intent.metadata?.payment_id || intent.metadata.payment_id !== String(payment.id)) {
      return res.status(400).json({ error: "Payment intent does not match this payment" });
    }

    const expectedAmount = Math.round(Number(payment.amount) * 100);
    if (intent.amount !== expectedAmount || intent.currency !== "usd") {
      return res.status(400).json({ error: "Payment intent amount/currency does not match this payment" });
    }

    if (intent.status !== "succeeded") {
      return res.status(400).json({ error: `Payment not completed (status: ${intent.status})`, status: intent.status });
    }

    if (payment.status === "paid") {
      return res.json({ ok: true, payment, alreadyPaid: true });
    }

    const updated = await markPaymentPaid(payment.id, intent.id);
    if (!updated) {
      const [refreshed] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, payment.id));
      return res.json({ ok: true, payment: refreshed, alreadyPaid: true });
    }
    res.json({ ok: true, payment: updated });
  } catch (err: any) {
    console.error("[stripe/confirm]", err);
    res.status(500).json({ error: err?.message ?? "Failed to confirm payment" });
  }
});

async function markPaymentPaid(paymentId: number, paymentIntentId: string) {
  const [current] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, paymentId));
  if (!current || current.status === "paid") return null;
  const baseNotes = (current.notes ?? "").replace(/(?:^|\s)stripe_pi:pi_[A-Za-z0-9]+/g, "").trim();
  const stamp = `Paid via Stripe (${paymentIntentId}) on ${new Date().toISOString()}`;
  const newNotes = baseNotes ? `${baseNotes}\n${stamp}` : stamp;
  // Atomic compare-and-set: only flip to paid if not already paid.
  const [updated] = await db
    .update(paymentsTable)
    .set({ status: "paid", paidAt: new Date(), notes: newNotes })
    .where(and(eq(paymentsTable.id, paymentId), ne(paymentsTable.status, "paid")))
    .returning();
  return updated ?? null;
}

export default router;
