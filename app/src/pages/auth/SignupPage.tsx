import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import {
  callEdge,
  fetchOAuthProviders,
  randomHex32,
  supabase,
  type OAuthProviders,
} from "../../lib/supabase";
import { pick, type Locale } from "../../lib/i18n";

type OAuthProviderId = keyof OAuthProviders;

const HANDLE_RE = /^[a-z0-9_]{4,24}$/;

function isPasswordTooLong(pwd: string): boolean {
  return new TextEncoder().encode(pwd).length > 72;
}

function mapSignupError(message: string, locale: Locale): string {
  const m = message.toLowerCase();
  if (m.includes("already registered") || m.includes("already exists")) {
    return pick(
      locale,
      "Un compte existe déjà avec cette adresse e-mail.",
      "An account already exists with this email address.",
    );
  }
  if (m.includes("password")) {
    return pick(
      locale,
      "Le mot de passe ne respecte pas les exigences de sécurité (12 caractères minimum).",
      "Password does not meet security requirements (minimum 12 characters).",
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
    "Impossible de créer le compte pour le moment. Réessaie.",
    "Could not create the account right now. Please try again.",
  );
}

function mapHandleError(code: string | undefined, locale: Locale): string {
  switch (code) {
    case "taken":
      return pick(
        locale,
        "Cet identifiant est déjà utilisé. Choisis-en un autre.",
        "This handle is already taken. Please choose another one.",
      );
    case "weak":
      return pick(
        locale,
        "Mot de passe trop faible. Utilise au moins 12 caractères variés.",
        "Password is too weak. Use at least 12 varied characters.",
      );
    case "limit":
      return pick(
        locale,
        "Trop de tentatives. Réessaie plus tard.",
        "Too many attempts. Please try again later.",
      );
    case "invalid":
      return pick(
        locale,
        "Identifiant invalide (4–24 caractères : a-z, 0-9, _) ou mot de passe invalide (12–72 octets).",
        "Invalid handle (4–24 chars: a-z, 0-9, _) or password (12–72 bytes).",
      );
    default:
      return pick(
        locale,
        "Erreur lors de la création du compte. Réessaie dans un instant.",
        "Error creating account. Please try again in a moment.",
      );
  }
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

export default function SignupPage() {
  const { session, config, locale } = useApp();

  const [providers, setProviders] = useState<OAuthProviders>({
    google: false,
    github: false,
    apple: false,
    azure: false,
  });
  const [oauthBusy, setOauthBusy] = useState<OAuthProviderId | null>(null);

  // Email signup state
  const [email, setEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Handle-only (no-email) signup state
  const [showHandleForm, setShowHandleForm] = useState(false);
  const [handle, setHandle] = useState("");
  const [handlePassword, setHandlePassword] = useState("");
  const [handlePasswordConfirm, setHandlePasswordConfirm] = useState("");
  const [handleBusy, setHandleBusy] = useState(false);
  const [createdHandle, setCreatedHandle] = useState<string | null>(null);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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

  if (session) {
    return <Navigate to="/app" replace />;
  }

  async function handleOAuth(provider: OAuthProviderId) {
    setError(null);
    setOauthBusy(provider);
    const redirectTo = `${window.location.origin}/connexion?next=${encodeURIComponent("/app")}`;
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
          "Impossible de démarrer l'inscription avec ce fournisseur.",
          "Could not start sign-up with this provider.",
        ),
      );
    }
  }

  async function handleEmailSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError(
        pick(
          locale,
          "Renseigne une adresse e-mail valide.",
          "Please enter a valid email address.",
        ),
      );
      return;
    }
    if (emailPassword.length < 12) {
      setError(
        pick(
          locale,
          "Le mot de passe doit contenir au moins 12 caractères.",
          "Password must be at least 12 characters long.",
        ),
      );
      return;
    }
    if (isPasswordTooLong(emailPassword)) {
      setError(
        pick(
          locale,
          "Le mot de passe est trop long (72 octets maximum).",
          "Password is too long (maximum 72 bytes).",
        ),
      );
      return;
    }

    setEmailBusy(true);
    const { error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: emailPassword,
      options: {
        emailRedirectTo: `${window.location.origin}/connexion`,
      },
    });
    setEmailBusy(false);

    if (signUpError) {
      setError(mapSignupError(signUpError.message, locale));
      return;
    }

    setEmailSent(true);
  }

  async function handleHandleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanHandle = handle.trim().toLowerCase();
    if (!HANDLE_RE.test(cleanHandle)) {
      setError(
        pick(
          locale,
          "L'identifiant doit contenir entre 4 et 24 caractères (lettres minuscules, chiffres ou _).",
          "Handle must be 4 to 24 characters (lowercase letters, digits, or _).",
        ),
      );
      return;
    }
    if (handlePassword.length < 12) {
      setError(
        pick(
          locale,
          "Le mot de passe doit contenir au moins 12 caractères.",
          "Password must be at least 12 characters long.",
        ),
      );
      return;
    }
    if (isPasswordTooLong(handlePassword)) {
      setError(
        pick(
          locale,
          "Le mot de passe est trop long (72 octets maximum).",
          "Password is too long (maximum 72 bytes).",
        ),
      );
      return;
    }
    if (handlePassword !== handlePasswordConfirm) {
      setError(
        pick(
          locale,
          "Les mots de passe ne correspondent pas.",
          "Passwords do not match.",
        ),
      );
      return;
    }

    const nextRecovery = randomHex32();
    setHandleBusy(true);
    try {
      const res = await callEdge<{ code?: string }>("cobalt-account", {
        action: "create",
        handle: cleanHandle,
        password: handlePassword,
        next: nextRecovery,
      });

      if (!res.ok || res.data?.code !== "created") {
        setError(mapHandleError(res.data?.code, locale));
        return;
      }

      setCreatedHandle(cleanHandle);
      setRecoveryCode(nextRecovery);
      setHandlePassword("");
      setHandlePasswordConfirm("");
    } catch {
      setError(mapHandleError(undefined, locale));
    } finally {
      setHandleBusy(false);
    }
  }

  async function handleCopy() {
    if (!recoveryCode) return;
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError(
        pick(
          locale,
          "Copie automatique impossible. Sélectionne et copie le code manuellement.",
          "Automatic copy failed. Please select and copy the code manually.",
        ),
      );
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

  const isLocked = emailBusy || handleBusy || oauthBusy !== null;

  if (recoveryCode && createdHandle) {
    return (
      <div className="container center-card">
        <div className="card auth-card stack">
          <h1>{pick(locale, "Compte créé", "Account created")}</h1>
          <div className="alert alert-warn" role="alert">
            {pick(
              locale,
              "Enregistre ce code de récupération maintenant : il ne sera affiché qu'une seule fois. Sans lui, tu ne pourras pas réinitialiser ton mot de passe.",
              "Save this recovery code now: it will only be displayed once. Without it, you cannot reset your password.",
            )}
          </div>

          <div className="field">
            <label>{pick(locale, "Ton identifiant", "Your handle")}</label>
            <div className="code-box" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
              {createdHandle}
            </div>
          </div>

          <div className="field">
            <label>{pick(locale, "Code de récupération unique", "One-time recovery code")}</label>
            <div className="code-box" aria-live="polite">
              {recoveryCode}
            </div>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <button type="button" className="btn full" onClick={() => void handleCopy()}>
            {copied
              ? pick(locale, "Code copié !", "Code copied!")
              : pick(locale, "Copier le code", "Copy code")}
          </button>

          <Link to="/connexion" className="btn btn-primary full">
            {pick(locale, "J'ai sauvegardé mon code — Connexion", "I saved my code — Sign in")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container center-card">
      <div className="card auth-card">
        <h1>{pick(locale, "Créer un compte", "Create an account")}</h1>
        <p className="muted small">
          {pick(
            locale,
            "Commence ton journal de trading en quelques secondes.",
            "Start your trading journal in seconds.",
          )}
        </p>

        {error && (
          <div className="alert alert-error mt-2" role="alert">
            {error}
          </div>
        )}

        {enabledOAuth.length > 0 && (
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
        )}

        {config.email_signup_enabled ? (
          <>
            {enabledOAuth.length > 0 && (
              <div className="divider">{pick(locale, "ou", "or")}</div>
            )}

            {emailSent ? (
              <div className="alert alert-ok mt-2" role="status">
                {pick(
                  locale,
                  "Inscription presque terminée ! Vérifie ta boîte de réception (et tes spams) et clique sur le lien de confirmation.",
                  "Almost done! Check your inbox (and spam folder) and click the confirmation link.",
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleEmailSignup(e)}
                className="stack mt-1"
                noValidate
              >
                <div className="field">
                  <label htmlFor="signup-email">
                    {pick(locale, "Adresse e-mail", "Email address")}
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="vous@exemple.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLocked}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="signup-password">
                    {pick(
                      locale,
                      "Mot de passe (12 caractères min.)",
                      "Password (12 chars min.)",
                    )}
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    disabled={isLocked}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary full"
                  disabled={isLocked}
                >
                  {emailBusy
                    ? pick(locale, "Création…", "Creating…")
                    : pick(locale, "Créer mon compte", "Create my account")}
                </button>
              </form>
            )}
          </>
        ) : (
          <div className="stack mt-2">
            <div className="alert" role="status">
              {pick(
                locale,
                "L'inscription par e-mail sera bientôt disponible. Utilise un fournisseur ci-dessus ou crée un compte avec identifiant.",
                "Email sign-up is coming soon. Use a provider above or create a handle-only account.",
              )}
            </div>

            <button
              type="button"
              className="btn btn-ghost full"
              aria-expanded={showHandleForm}
              aria-controls="handle-signup-panel"
              onClick={() => {
                setError(null);
                setShowHandleForm((prev) => !prev);
              }}
            >
              {pick(
                locale,
                "Créer un compte avec identifiant (sans e-mail)",
                "Create a handle account (no email)",
              )}
            </button>

            {showHandleForm && (
              <form
                id="handle-signup-panel"
                onSubmit={(e) => void handleHandleSignup(e)}
                className="stack"
                noValidate
              >
                <div className="field">
                  <label htmlFor="signup-handle">
                    {pick(
                      locale,
                      "Identifiant (4–24 : a-z, 0-9, _)",
                      "Handle (4–24: a-z, 0-9, _)",
                    )}
                  </label>
                  <input
                    id="signup-handle"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    pattern="[a-z0-9_]{4,24}"
                    placeholder="trader_pro"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    disabled={isLocked}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="signup-handle-password">
                    {pick(
                      locale,
                      "Mot de passe (12 caractères min.)",
                      "Password (12 chars min.)",
                    )}
                  </label>
                  <input
                    id="signup-handle-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={handlePassword}
                    onChange={(e) => setHandlePassword(e.target.value)}
                    disabled={isLocked}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="signup-handle-confirm">
                    {pick(locale, "Confirmer le mot de passe", "Confirm password")}
                  </label>
                  <input
                    id="signup-handle-confirm"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={handlePasswordConfirm}
                    onChange={(e) => setHandlePasswordConfirm(e.target.value)}
                    disabled={isLocked}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary full"
                  disabled={isLocked}
                >
                  {handleBusy
                    ? pick(locale, "Création…", "Creating…")
                    : pick(locale, "Créer le compte", "Create account")}
                </button>
              </form>
            )}
          </div>
        )}

        <p className="muted small mt-2" style={{ textAlign: "center", marginBottom: 0 }}>
          {pick(locale, "Déjà inscrit ? ", "Already have an account? ")}
          <Link to="/connexion" className="link">
            {pick(locale, "Se connecter", "Sign in")}
          </Link>
        </p>
      </div>
    </div>
  );
}
