import { useEffect, useState } from "react";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import type { Appearance } from "@stripe/stripe-js";
import { CreditCard, X, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { getStripe, stripeApi } from "../lib/stripe";

type PaymentRow = {
  id: number;
  type: string;
  amount: number;
  dueDate: string;
};

type Props = {
  payment: PaymentRow;
  onClose: () => void;
  onPaid: () => void;
};

const appearance: Appearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#2563eb",
    borderRadius: "10px",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
};

export default function PayWithCardModal({ payment, onClose, onPaid }: Props) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripePromise] = useState(() => getStripe());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(stripeApi(`/stripe/payments/${payment.id}/create-intent`), {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? "Could not start payment");
        } else if (data.alreadyPaid) {
          onPaid();
        } else {
          setClientSecret(data.clientSecret);
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Network error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [payment.id, onPaid]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="bg-card w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border sticky top-0 bg-card z-10">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-base">Pay with Card</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <div className="bg-muted/50 rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                {payment.type.replace(/_/g, " ")}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Due {new Date(payment.dueDate).toLocaleDateString()}
              </div>
            </div>
            <div className="text-2xl font-bold">${payment.amount.toFixed(2)}</div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Preparing secure checkout…
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {clientSecret && stripePromise && (
            <Elements stripe={stripePromise} options={{ clientSecret, appearance }}>
              <CheckoutForm
                paymentId={payment.id}
                amount={payment.amount}
                onPaid={onPaid}
                onClose={onClose}
              />
            </Elements>
          )}

          <p className="text-[11px] text-muted-foreground text-center mt-4 leading-relaxed">
            Payments are processed securely by Stripe. We accept all major credit and debit cards.
          </p>
        </div>
      </div>
    </div>
  );
}

function CheckoutForm({
  paymentId,
  amount,
  onPaid,
  onClose,
}: {
  paymentId: number;
  amount: number;
  onPaid: () => void;
  onClose: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setErr(null);

    const { error: submitError } = await elements.submit();
    if (submitError) {
      setErr(submitError.message ?? "Card validation failed");
      setSubmitting(false);
      return;
    }

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    });

    if (error) {
      setErr(error.message ?? "Payment failed");
      setSubmitting(false);
      return;
    }

    if (paymentIntent?.status === "succeeded") {
      try {
        const res = await fetch(stripeApi(`/stripe/payments/${paymentId}/confirm`), {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentIntentId: paymentIntent.id }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setErr(data.error ?? "Payment was charged but could not be recorded. Contact management.");
          setSubmitting(false);
          return;
        }
      } catch {
        setErr("Payment was charged but could not be recorded. Contact management.");
        setSubmitting(false);
        return;
      }

      setSuccess(true);
      setSubmitting(false);
      setTimeout(() => {
        onPaid();
      }, 1400);
      return;
    }

    setErr(`Payment status: ${paymentIntent?.status ?? "unknown"}`);
    setSubmitting(false);
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="font-semibold text-lg">Payment Successful</div>
        <div className="text-sm text-muted-foreground mt-1">
          ${amount.toFixed(2)} has been charged. Thank you!
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement options={{ layout: "tabs" }} />

      {err && (
        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{err}</span>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="flex-1 px-4 py-3 rounded-xl border border-border text-sm font-semibold hover:bg-muted disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || !elements || submitting}
          className="flex-[2] flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-3 rounded-xl text-sm font-semibold shadow hover:bg-primary/90 disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Processing…
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4" /> Pay ${amount.toFixed(2)}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
