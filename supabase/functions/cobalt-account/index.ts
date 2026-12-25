import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import Stripe from "npm:stripe@17.7.0";

const api = Deno.env.get("SUPABASE_URL")!;
const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim();
const admin = createClient(api, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const digest = async (value: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  const headers = {
    "Access-Control-Allow-Origin":
      /^(https:\/\/pulsejournal-app\.netlify\.app|https:\/\/pulsejournal\.issadyacine473\.workers\.dev|http:\/\/(localhost|127\.0\.0\.1):\d+)$/.test(
        origin,
      )
        ? origin
        : "https://pulsejournal.issadyacine473.workers.dev",
    "Access-Control-Allow-Headers":
      "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const reply = (status: number, code: string) =>
    Response.json({ code }, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (
    req.method !== "POST" ||
    !req.headers.get("apikey") ||
    Number(req.headers.get("Content-Length")) > 2048
  )
    return reply(400, "invalid");
  try {
    const { action, handle, password, recovery, next } = await req.json();
    if (action === "delete") {
      const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
      if (!token || typeof password !== "string" || !password)
        return reply(401, "credentials");
      const {
        data: { user },
      } = await admin.auth.getUser(token);
      if (!user || user.is_anonymous) return reply(401, "credentials");

      const lim = await admin.rpc("cobalt_attempt", {
        k: await digest("delete:" + user.id),
      });
      if (lim.error) return reply(500, "service");
      if (!lim.data) return reply(429, "limit");

      const isEmailPasswordUser =
        user.app_metadata?.provider === "email" && Boolean(user.email);
      if (isEmailPasswordUser) {
        const check = createClient(api, Deno.env.get("SUPABASE_ANON_KEY")!, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data } = await check.auth.signInWithPassword({
          email: user.email!,
          password,
        });
        if (data.user?.id !== user.id) return reply(403, "credentials");
      } else {
        if (password !== "SUPPRIMER") return reply(403, "credentials");
      }

      // Cancel active Stripe subscription if configured
      if (stripeKey) {
        const { data: sub, error: subError } = await admin
          .from("subscriptions")
          .select("stripe_subscription_id")
          .eq("owner_id", user.id)
          .maybeSingle();
        if (subError) return reply(500, "service");
        if (sub?.stripe_subscription_id) {
          try {
            const stripe = new Stripe(stripeKey, {
              apiVersion: "2025-02-24.acacia",
            });
            await stripe.subscriptions.cancel(sub.stripe_subscription_id);
          } catch (e) {
            // Already canceled is fine. Otherwise keep the account: deleting it would
            // leave a subscription that charges someone who can no longer sign in.
            if ((e as { code?: string })?.code !== "resource_missing") {
              console.error("stripe cancel on delete error:", e);
              return reply(503, "billing");
            }
          }
        }
      }

      // Delete user screenshots from private Storage bucket
      try {
        const bucket = admin.storage.from("screenshots");
        for (;;) {
          const { data: files, error } = await bucket.list(user.id, {
            limit: 1000,
          });
          if (error) throw error;
          if (!files?.length) break;
          const removed = await bucket.remove(
            files.map((f) => `${user.id}/${f.name}`),
          );
          if (removed.error) throw removed.error;
          if (!removed.data?.length) break;
        }
      } catch (e) {
        console.error("storage cleanup on delete error:", e);
      }

      const { error } = await admin.auth.admin.deleteUser(user.id);
      return error ? reply(500, "service") : reply(200, "deleted");
    }
    if (
      !["create", "recover"].includes(action) ||
      typeof handle !== "string" ||
      !/^[a-z0-9_]{4,24}$/.test(handle) ||
      typeof password !== "string" ||
      password.length < 12 ||
      new TextEncoder().encode(password).length > 72 ||
      typeof next !== "string" ||
      !/^[a-f0-9]{64}$/.test(next)
    )
      return reply(400, "invalid");
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      "unknown";
    const limit = await admin.rpc("cobalt_attempt", {
      k: await digest(ip + action),
    });
    if (limit.error) return reply(500, "service");
    if (!limit.data) return reply(429, "limit");
    const hash = await digest(next);
    if (action === "create") {
      const { data, error } = await admin.auth.admin.createUser({
        email: handle + "@accounts.pulsejournal.invalid",
        password,
        email_confirm: true,
      });
      if (error || !data.user)
        return reply(
          400,
          error?.code === "email_exists"
            ? "taken"
            : error?.code === "weak_password"
              ? "weak"
              : "create_failed",
        );
      const record = await admin
        .from("cobalt_recovery")
        .insert({ uid: data.user.id, handle, digest: hash });
      if (record.error) {
        await admin.auth.admin.deleteUser(data.user.id);
        return reply(500, "service");
      }
      return reply(200, "created");
    }
    if (typeof recovery !== "string" || !/^[a-f0-9]{64}$/.test(recovery))
      return reply(400, "code");
    const old = await digest(recovery);
    const changed = await admin
      .from("cobalt_recovery")
      .update({ digest: hash })
      .eq("handle", handle)
      .eq("digest", old)
      .select("uid")
      .maybeSingle();
    if (!changed.data) return reply(400, "code");
    const { error } = await admin.auth.admin.updateUserById(changed.data.uid, {
      password,
    });
    if (error) {
      await admin
        .from("cobalt_recovery")
        .update({ digest: old })
        .eq("uid", changed.data.uid)
        .eq("digest", hash);
      return reply(400, "weak");
    }
    return reply(200, "reset");
  } catch {
    return reply(500, "service");
  }
});
