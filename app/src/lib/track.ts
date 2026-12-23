import { supabase } from "./supabase";

const SESSION_KEY = "pj_session_id";

function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      const buf = new Uint8Array(16);
      crypto.getRandomValues(buf);
      id = Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "nosession";
  }
}

export function trackEvent(
  kind: "pageview" | "error",
  path: string,
  detail: string | null = null,
) {
  try {
    const cleanPath = (path || "/").slice(0, 200);
    const cleanDetail = detail ? String(detail).slice(0, 2000) : null;
    void supabase.rpc("track_event", {
      kind,
      path: cleanPath,
      detail: cleanDetail ?? undefined,
      session: getSessionId(),
    });
  } catch {
    // never disrupt UX for analytics
  }
}

let installed = false;
export function installGlobalErrorTracking() {
  if (installed || typeof window === "undefined") return;
  installed = true;

  window.addEventListener("error", (event) => {
    const msg = `${event.message || "Error"} ${event.error?.stack || ""}`.trim();
    trackEvent("error", window.location.pathname, msg);
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? `${reason.message} ${reason.stack || ""}`
        : String(reason ?? "Unhandled rejection");
    trackEvent("error", window.location.pathname, msg);
  });
}
