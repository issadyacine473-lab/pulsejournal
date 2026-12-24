import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import Stripe from "npm:stripe@17.7.0";

const api = Deno.env.get("SUPABASE_URL")!;
const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim();
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET")?.trim();

const service = createClient(api, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cryptoProvider = Stripe.createSubtleCryptoProvider();

async function upsertSubscription(
  stripe: Stripe,
  sub: Stripe.Subscription,
  fallbackUid?: string | null,
) {
  const customerId =
    typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
  let uid = sub.metadata?.uid || fallbackUid || null;

  if (!uid && customerId) {
    const { data, error } = await service
      .from("subscriptions")
      .select("owner_id")
      .eq("stripe_customer_id", customerId)
      .maybeSingle();
    if (error) throw error;
    uid = data?.owner_id ?? null;
  }

  if (!uid && customerId) {
    const customer = await stripe.customers.retrieve(customerId);
    if (!customer.deleted) {
      uid = customer.metadata?.uid || null;
    }
  }

  if (!uid) {
    console.error("stripe-webhook: unable to resolve uid for sub", sub.id);
    return;
  }

  const priceId = sub.items?.data?.[0]?.price?.id ?? null;
  const periodEnd = sub.current_period_end
    ? new Date(sub.current_period_end * 1000).toISOString()
    : null;

  const { error } = await service.from("subscriptions").upsert(
    {
      owner_id: uid,
      stripe_customer_id: customerId ?? null,
      stripe_subscription_id: sub.id,
      status: sub.status,
      price_id: priceId,
      current_period_end: periodEnd,
      cancel_at_period_end: Boolean(sub.cancel_at_period_end),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "owner_id" },
  );
  if (error) {
    // The account was deleted: retrying can never succeed.
    if (error.code === "23503") {
      console.warn("stripe-webhook: account no longer exists for sub", sub.id);
      return;
    }
    // Surfaces as a 500 so that Stripe retries the event.
    throw error;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "method_not_allowed" }, { status: 405 });
  }
  if (!stripeKey || !webhookSecret) {
    return Response.json({ error: "webhook_disabled" }, { status: 503 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return Response.json({ error: "missing_signature" }, { status: 400 });

  const stripe = new Stripe(stripeKey, { apiVersion: "2025-02-24.acacia" });
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      sig,
      webhookSecret,
      undefined,
      cryptoProvider,
    );
  } catch (err) {
    console.error("stripe-webhook signature failed:", err);
    return Response.json({ error: "invalid_signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const subId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;
        if (subId) {
          const sub = await stripe.subscriptions.retrieve(subId);
          await upsertSubscription(stripe, sub, session.metadata?.uid);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        // Events can be retried or arrive out of order: always store the current state.
        const { id } = event.data.object as Stripe.Subscription;
        const sub = await stripe.subscriptions.retrieve(id);
        await upsertSubscription(stripe, sub);
        break;
      }
      default:
        break;
    }
    return Response.json({ received: true });
  } catch (err) {
    console.error("stripe-webhook handler error:", err);
    return Response.json({ error: "handler_error" }, { status: 500 });
  }
});
