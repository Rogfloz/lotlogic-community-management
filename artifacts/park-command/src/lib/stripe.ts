import { loadStripe, type Stripe } from "@stripe/stripe-js";

const BASE = import.meta.env.BASE_URL ?? "/";
const api = (path: string) => `${BASE}api${path}`;

let stripePromise: Promise<Stripe | null> | null = null;

export function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = (async () => {
      const res = await fetch(api("/stripe/config"), { credentials: "include" });
      if (!res.ok) throw new Error("Could not load Stripe configuration");
      const { publishableKey } = await res.json();
      if (!publishableKey) throw new Error("Stripe publishable key missing");
      return loadStripe(publishableKey);
    })();
  }
  return stripePromise;
}

export const stripeApi = api;
