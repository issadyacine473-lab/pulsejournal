import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    flowType: "pkce",
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
});

export interface OAuthProviders {
  google: boolean;
  github: boolean;
  apple: boolean;
  azure: boolean;
}

export async function fetchOAuthProviders(signal?: AbortSignal): Promise<OAuthProviders> {
  const fallback: OAuthProviders = { google: true, github: true, apple: false, azure: false };
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_ANON_KEY },
      signal,
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    const ext = json?.external ?? {};
    return {
      google: Boolean(ext.google),
      github: Boolean(ext.github),
      apple: Boolean(ext.apple),
      azure: Boolean(ext.azure),
    };
  } catch {
    return fallback;
  }
}

export async function callEdge<T = Record<string, unknown>>(
  fnName: string,
  body: Record<string, unknown>,
  accessToken?: string | null,
): Promise<{ ok: boolean; status: number; data: T }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY,
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${fnName}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  let data: T;
  try {
    data = (await res.json()) as T;
  } catch {
    data = {} as T;
  }
  return { ok: res.ok, status: res.status, data };
}

export function isPlanLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const msg = String((err as { message?: string }).message ?? "");
  return msg.includes("plan_limit");
}

export function randomHex32(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type AppConfig = {
  billing_enabled: boolean;
  email_signup_enabled: boolean;
  pro_price_eur: number;
  trial_days: number;
};

export type PlanInfo = {
  pro: boolean;
  billing_enabled: boolean;
  status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  trades_this_month: number;
  journals: number;
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Journal = Database["public"]["Tables"]["journals"]["Row"];
export type Trade = Database["public"]["Tables"]["trades"]["Row"];
export type NoteTemplate = Database["public"]["Tables"]["note_templates"]["Row"];
