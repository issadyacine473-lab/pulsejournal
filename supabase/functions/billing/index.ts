import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import Stripe from "npm:stripe@17.7.0";

const api = Deno.env.get("SUPABASE_URL")!;
const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim();
const priceId = Deno.env.get("STRIPE_PRICE_ID")?.trim();
const siteUrl =
  Deno.env.get("SITE_URL")?.trim() || "https://pulsejournal.issadyacine473.workers.dev";

const service = createClient(api, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function corsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin":
      /^(https:\/\/pulsejournal-app\.netlify\.app|https:\/\/pulsejournal\.issadyacine473\.workers\.dev|http:\/\/(localhost|127\.0\.0\.1):\d+)$/.test(
        origin,
      )
        ? origin
        : siteUrl,
    "Access-Control-Allow-Headers":
      "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req);
  const reply = (v: object, status = 200) =>
    Response.json(v, { status, headers });

  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST" || Number(req.headers.get("content-length")) > 2048)
    return reply({ error: "invalid" }, 400);

  if (!stripeKey) return reply({ error: "billing_disabled" }, 503);

  try {
    const token = req.headers
      .get("authorization")
      ?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return reply({ error: "login" }, 401);

    const {
      data: { user },
      error: authErr,
    } = await service.auth.getUser(token);
    if (authErr || !user || user.is_anonymous)
      return reply({ error: "login" }, 401);

    const { action } = await req.json();
    if (!["checkout", "portal"].includes(action))
      return reply({ error: "invalid" }, 400);

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-02-24.acacia" });

    const { data: existing, error: existingErr } = await service
      .from("subscriptions")
      .select("stripe_customer_id, stripe_subscription_id")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (existingErr) throw existingErr;

    const openPortal = async (customer: string) => {
      const portal = await stripe.billingPortal.sessions.create({
        customer,
        return_url: `${siteUrl}/app/compte`,
      });
      return reply({ url: portal.url });
    };

    if (action === "portal") {
      if (!existing?.stripe_customer_id)
        return reply({ error: "no_customer" }, 400);
      return await openPortal(existing.stripe_customer_id);
    }

    if (!priceId) return reply({ error: "billing_disabled" }, 503);

    let customerId = existing?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email:
          user.email && !user.email.endsWith("@accounts.pulsejournal.invalid")
            ? user.email
            : undefined,
        metadata: { uid: user.id },
      });
      customerId = customer.id;
      const { error: saveErr } = await service.from("subscriptions").upsert(
        {
          owner_id: user.id,
          stripe_customer_id: customerId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "owner_id" },
      );
      if (saveErr) throw saveErr;
    }

    // Ask Stripe rather than our table, which can lag behind the webhook: a second
    // checkout would otherwise create a second subscription and charge twice.
    const subs = await stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 100,
    });
    if (
      subs.data.some((s) =>
        ["active", "trialing", "past_due", "unpaid", "paused"].includes(
          s.status,
        ),
      )
    )
      return await openPortal(customerId);

    const hasHadSub =
      Boolean(existing?.stripe_subscription_id) ||
      subs.data.some((s) => s.status === "canceled");
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true,
      subscription_data: {
        ...(hasHadSub ? {} : { trial_period_days: 7 }),
        metadata: { uid: user.id },
      },
      metadata: { uid: user.id },
      success_url: `${siteUrl}/app/compte?billing=success`,
      cancel_url: `${siteUrl}/tarifs`,
    });

    return reply({ url: session.url });
  } catch (err) {
    console.error("billing error:", err);
    return reply({ error: "unavailable" }, 503);
  }
});
