import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  supabase,
  callEdge,
  type AppConfig,
  type PlanInfo,
  type Profile,
} from "../lib/supabase";
import type { Locale } from "../lib/i18n";

interface AppContextValue {
  session: Session | null;
  authReady: boolean;
  profile: Profile | null;
  config: AppConfig;
  plan: PlanInfo | null;
  isStaff: boolean;
  mistralOnline: boolean;
  locale: Locale;
  setLocale: (l: Locale) => void;
  refreshProfile: () => Promise<void>;
  refreshPlan: () => Promise<void>;
  signOut: () => Promise<void>;
}

const defaultConfig: AppConfig = {
  billing_enabled: false,
  email_signup_enabled: false,
  pro_price_eur: 5,
  trial_days: 7,
};

const AppContext = createContext<AppContextValue>({
  session: null,
  authReady: false,
  profile: null,
  config: defaultConfig,
  plan: null,
  isStaff: false,
  mistralOnline: false,
  locale: "fr",
  setLocale: () => {},
  refreshProfile: async () => {},
  refreshPlan: async () => {},
  signOut: async () => {},
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [config, setConfig] = useState<AppConfig>(defaultConfig);
  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [isStaff, setIsStaff] = useState(false);
  const [mistralOnline, setMistralOnline] = useState(false);
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      return localStorage.getItem("pj_locale") === "en" ? "en" : "fr";
    } catch {
      return "fr";
    }
  });

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem("pj_locale", l);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    supabase
      .from("app_config")
      .select("key, value")
      .then(({ data }) => {
        if (!data) return;
        const map = new Map(data.map((r) => [r.key, r.value]));
        setConfig({
          billing_enabled: Boolean(map.get("billing_enabled")),
          email_signup_enabled: Boolean(map.get("email_signup_enabled")),
          pro_price_eur: Number(map.get("pro_price_eur") ?? 5),
          trial_days: Number(map.get("trial_days") ?? 7),
        });
      });
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setAuthReady(true);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .maybeSingle();
    if (data) {
      setProfile(data);
      if (data.locale === "en" || data.locale === "fr") {
        setLocaleState(data.locale);
      }
      document.documentElement.classList.toggle("reduce-motion", Boolean(data.reduced_motion));
    }
  }, [session?.user]);

  const refreshPlan = useCallback(async () => {
    if (!session?.user) {
      setPlan(null);
      return;
    }
    const { data } = await supabase.rpc("my_plan");
    if (data && typeof data === "object") {
      setPlan(data as unknown as PlanInfo);
    }
  }, [session?.user]);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      setPlan(null);
      setIsStaff(false);
      setMistralOnline(false);
      return;
    }
    void refreshProfile();
    void refreshPlan();
    void callEdge<{ staff?: boolean; mistral?: boolean }>(
      "pulse-services",
      { action: "status" },
      session.access_token,
    ).then((res) => {
      if (res.ok) {
        setIsStaff(Boolean(res.data?.staff));
        setMistralOnline(Boolean(res.data?.mistral));
      }
    });
  }, [session?.user?.id, session?.access_token, refreshProfile, refreshPlan]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setPlan(null);
    setIsStaff(false);
  }, []);

  return (
    <AppContext.Provider
      value={{
        session,
        authReady,
        profile,
        config,
        plan,
        isStaff,
        mistralOnline,
        locale,
        setLocale,
        refreshProfile,
        refreshPlan,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
