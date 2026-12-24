import React, { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { PasswordInput } from "../../components/PasswordInput";
import { useApp } from "../../context/AppContext";
import {
  fetchOAuthProviders,
  supabase,
  type OAuthProviders,
} from "../../lib/supabase";
import { pick, type Locale } from "../../lib/i18n";

type OAuthProviderId = keyof OAuthProviders;

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return "/app";
  }
  return raw;
}

function mapLoginError(message: string, locale: Locale): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return pick(
      locale,
      "Identifiant ou mot de passe incorrect.",
      "Invalid email/handle or password.",
    );
  }
  if (m.includes("email not confirmed")) {
    return pick(
      locale,
      "Ton adresse e-mail n'est pas encore confirmée. Vérifie ta boîte de réception.",
      "Your email address is not confirmed yet. Please check your inbox.",
    );
  }
  if (m.includes("rate limit") || m.includes("too many requests")) {
    return pick(
      locale,
      "Trop de tentatives. Patiente quelques instants avant de réessayer.",
      "Too many attempts. Please wait a moment before trying again.",
    );
  }
  return pick(
    locale,
    "Connexion impossible. Vérifie tes identifiants et réessaie.",
    "Unable to sign in. Please check your credentials and try again.",
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.4l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.9z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.5 0 4.7-.8 6.2-2.3l-2.9-2.4c-.8.5-1.9.9-3.3.9-2.5 0-4.7-1.7-5.4-4l-3.3 2.5c1.5 3.1 4.8 5.3 8.7 5.3z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.2 1.2-1 2.2-2.2 2.9l2.9 2.4c1.7-1.6 2.9-4 2.9-7.6z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.49 0-.24-.01-1.05-.01-1.9-2.78.62-3.37-1.22-3.37-1.22-.45-1.19-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.85.09-.67.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.85c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.26C22 6.58 17.52 2 12 2z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.37 12.6c-.02-2.28 1.86-3.38 1.95-3.43-1.07-1.56-2.72-1.77-3.3-1.8-1.4-.14-2.75.83-3.46.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.75 2.28-1.6 2.77-.41 6.87 1.15 9.12.76 1.1 1.67 2.34 2.86 2.29 1.15-.05 1.59-.74 2.98-.74 1.39 0 1.79.74 3 .72 1.24-.02 2.02-1.12 2.78-2.23.88-1.28 1.24-2.53 1.26-2.59-.03-.01-2.44-.94-2.47-3.66zM14.12 5.93c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.75-.96 2.79 1.02.08 2.06-.52 2.69-1.26z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9.5" height="9.5" fill="#F25022" />
      <rect x="12.5" y="2" width="9.5" height="9.5" fill="#7FBA00" />
      <rect x="2" y="12.5" width="9.5" height="9.5" fill="#00A4EF" />
      <rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#FFB900" />
    </svg>
  );
}

export default function LoginPage() {
  const { session, locale } = useApp();
  const [searchParams] = useSearchParams();
  const next = sanitizeNext(searchParams.get("next"));

  const [providers, setProviders] = useState<OAuthProviders>({
    google: false,
    github: false,
    apple: false,
    azure: false,
  });
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<OAuthProviderId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetchOAuthProviders(controller.signal).then((data) => {
      if (!controller.signal.aborted) {
        setProviders(data);
      }
    });
    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const oauthErr = searchParams.get("error_description") ?? searchParams.get("error");
    if (oauthErr) {
      setError(
        pick(
          locale,
          "La connexion externe a échoué ou a été annulée. Réessaie.",
          "External sign-in failed or was canceled. Please try again.",
        ),
      );
    }
  }, [searchParams, locale]);

  if (session) {
    return <Navigate to={next} replace />;
  }

  async function handleOAuth(provider: OAuthProviderId) {
    setError(null);
    setOauthBusy(provider);
    const redirectTo = `${window.location.origin}/connexion?next=${encodeURIComponent(next)}`;
    const options: {
      redirectTo: string;
      queryParams?: Record<string, string>;
      scopes?: string;
    } = { redirectTo };

    if (provider === "google") {
      options.queryParams = { prompt: "select_account" };
    } else if (provider === "azure") {
      options.scopes = "email";
    }

    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider,
      options,
    });

    if (authError) {
      setOauthBusy(null);
      setError(
        pick(
          locale,
          "Impossible de démarrer la connexion avec ce fournisseur.",
          "Could not start sign-in with this provider.",
        ),
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const rawId = identifier.trim().toLowerCase();
    if (!rawId || !password) {
      setError(
        pick(
          locale,
          "Renseigne ton identifiant (ou e-mail) et ton mot de passe.",
          "Please enter your handle (or email) and password.",
        ),
      );
      return;
    }

    const email = rawId.includes("@")
      ? rawId
      : `${rawId}@accounts.pulsejournal.invalid`;

    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);

    if (signInError) {
      setError(mapLoginError(signInError.message, locale));
    }
  }

  const enabledOAuth: Array<{
    id: OAuthProviderId;
    label: string;
    icon: React.ReactNode;
  }> = [
    ...(providers.google
      ? [
          {
            id: "google" as const,
            label: pick(locale, "Continuer avec Google", "Continue with Google"),
            icon: <GoogleIcon />,
          },
        ]
      : []),
    ...(providers.github
      ? [
          {
            id: "github" as const,
            label: pick(locale, "Continuer avec GitHub", "Continue with GitHub"),
            icon: <GitHubIcon />,
          },
        ]
      : []),
    ...(providers.apple
      ? [
          {
            id: "apple" as const,
            label: pick(locale, "Continuer avec Apple", "Continue with Apple"),
            icon: <AppleIcon />,
          },
        ]
      : []),
    ...(providers.azure
      ? [
          {
            id: "azure" as const,
            label: pick(locale, "Continuer avec Microsoft", "Continue with Microsoft"),
            icon: <MicrosoftIcon />,
          },
        ]
      : []),
  ];

  const isLocked = busy || oauthBusy !== null;

  return (
    <div className="container center-card">
      <div className="card auth-card">
        <h1>{pick(locale, "Connexion", "Sign in")}</h1>
        <p className="muted small">
          {pick(
            locale,
            "Retrouve ton journal sur tous tes appareils.",
            "Your journal, on all your devices.",
          )}
        </p>

        {error && (
          <div className="alert alert-error mt-2" role="alert">
            {error}
          </div>
        )}

        {enabledOAuth.length > 0 && (
          <>
            <div className="oauth-stack mt-2">
              {enabledOAuth.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="btn full"
                  disabled={isLocked}
                  onClick={() => void handleOAuth(item.id)}
                >
                  {item.icon}
                  <span>
                    {oauthBusy === item.id
                      ? pick(locale, "Redirection…", "Redirecting…")
                      : item.label}
                  </span>
                </button>
              ))}
            </div>
            <div className="divider">{pick(locale, "ou", "or")}</div>
          </>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="stack mt-1" noValidate>
          <div className="field">
            <label htmlFor="login-identifier">
              {pick(locale, "E-mail ou identifiant", "Email or handle")}
            </label>
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={pick(locale, "ex. carnet_bleu", "e.g. blue_book")}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={isLocked}
              required
            />
          </div>

          <div className="field">
            <div className="row-between">
              <label htmlFor="login-password">
                {pick(locale, "Mot de passe", "Password")}
              </label>
              <Link to="/mot-de-passe-oublie" className="link small">
                {pick(locale, "Mot de passe oublié ?", "Forgot password?")}
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLocked}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary full" disabled={isLocked}>
            {busy
              ? pick(locale, "Connexion…", "Signing in…")
              : pick(locale, "Se connecter", "Sign in")}
          </button>
        </form>

        <p className="muted small mt-2" style={{ textAlign: "center", marginBottom: 0 }}>
          {pick(locale, "Pas encore de compte ? ", "No account yet? ")}
          <Link to="/inscription" className="link">
            {pick(locale, "Créer un compte", "Create an account")}
          </Link>
        </p>
      </div>
    </div>
  );
}
