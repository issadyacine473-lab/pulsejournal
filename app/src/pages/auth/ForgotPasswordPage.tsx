import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PasswordInput } from "../../components/PasswordInput";
import { useApp } from "../../context/AppContext";
import { callEdge, randomHex32, supabase } from "../../lib/supabase";
import { pick, type Locale } from "../../lib/i18n";

const HANDLE_RE = /^[a-z0-9_]{4,24}$/;
const HEX64_RE = /^[a-f0-9]{64}$/;

type RecoveryTab = "email" | "recovery";

function isPasswordTooLong(pwd: string): boolean {
  return new TextEncoder().encode(pwd).length > 72;
}

function mapRecoverError(code: string | undefined, locale: Locale): string {
  switch (code) {
    case "code":
      return pick(
        locale,
        "Identifiant ou code de récupération invalide.",
        "Invalid handle or recovery code.",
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
        "Vérifie le format de l'identifiant (4–24 caractères) et du mot de passe (12–72 octets).",
        "Check the handle format (4–24 chars) and password length (12–72 bytes).",
      );
    default:
      return pick(
        locale,
        "Impossible de réinitialiser le mot de passe pour le moment.",
        "Unable to reset password right now.",
      );
  }
}

export default function ForgotPasswordPage() {
  const { config, locale } = useApp();
  const [tab, setTab] = useState<RecoveryTab>(
    config.email_signup_enabled ? "email" : "recovery",
  );
  const [tabTouched, setTabTouched] = useState(false);

  // Email reset state
  const [email, setEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Recovery code reset state
  const [handle, setHandle] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [nextRecoveryCode, setNextRecoveryCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tabTouched && config.email_signup_enabled) {
      setTab("email");
    }
    if (!config.email_signup_enabled && tab === "email") {
      setTab("recovery");
    }
  }, [config.email_signup_enabled, tab, tabTouched]);

  function selectTab(nextTab: RecoveryTab) {
    setError(null);
    setTabTouched(true);
    setTab(nextTab);
  }

  async function handleEmailReset(e: React.FormEvent) {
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

    setEmailBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      cleanEmail,
      {
        redirectTo: `${window.location.origin}/reinitialiser`,
      },
    );
    setEmailBusy(false);

    if (resetError) {
      setError(
        pick(
          locale,
          "Impossible d'envoyer l'e-mail de réinitialisation. Réessaie plus tard.",
          "Unable to send the reset email. Please try again later.",
        ),
      );
      return;
    }

    setEmailSent(true);
  }

  async function handleRecoveryReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanHandle = handle.trim().toLowerCase();
    const cleanCode = code.trim().toLowerCase();

    if (!HANDLE_RE.test(cleanHandle)) {
      setError(
        pick(
          locale,
          "Identifiant invalide (4–24 caractères : a-z, 0-9, _).",
          "Invalid handle (4–24 chars: a-z, 0-9, _).",
        ),
      );
      return;
    }
    if (!HEX64_RE.test(cleanCode)) {
      setError(
        pick(
          locale,
          "Le code de récupération doit contenir 64 caractères hexadécimaux.",
          "The recovery code must be 64 hexadecimal characters.",
        ),
      );
      return;
    }
    if (newPassword.length < 12) {
      setError(
        pick(
          locale,
          "Le nouveau mot de passe doit contenir au moins 12 caractères.",
          "New password must be at least 12 characters long.",
        ),
      );
      return;
    }
    if (isPasswordTooLong(newPassword)) {
      setError(
        pick(
          locale,
          "Le mot de passe est trop long (72 octets maximum).",
          "Password is too long (maximum 72 bytes).",
        ),
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        pick(
          locale,
          "Les mots de passe ne correspondent pas.",
          "Passwords do not match.",
        ),
      );
      return;
    }

    const nextCode = randomHex32();
    setRecoveryBusy(true);
    try {
      const res = await callEdge<{ code?: string }>("cobalt-account", {
        action: "recover",
        handle: cleanHandle,
        recovery: cleanCode,
        password: newPassword,
        next: nextCode,
      });

      if (!res.ok || res.data?.code !== "reset") {
        setError(mapRecoverError(res.data?.code, locale));
        return;
      }

      setNextRecoveryCode(nextCode);
      setCode("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setError(mapRecoverError(undefined, locale));
    } finally {
      setRecoveryBusy(false);
    }
  }

  async function handleCopy() {
    if (!nextRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(nextRecoveryCode);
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

  if (nextRecoveryCode) {
    return (
      <div className="container center-card">
        <div className="card auth-card stack">
          <h1>{pick(locale, "Mot de passe réinitialisé", "Password reset")}</h1>
          <div className="alert alert-ok" role="status">
            {pick(
              locale,
              "Ton mot de passe a été mis à jour. L'ancien code de récupération est désormais invalide.",
              "Your password has been updated. Your previous recovery code is now invalid.",
            )}
          </div>
          <div className="alert alert-warn" role="alert">
            {pick(
              locale,
              "Sauvegarde ce nouveau code de récupération : il ne sera affiché qu'une seule fois.",
              "Save this new recovery code: it will only be displayed once.",
            )}
          </div>

          <div className="field">
            <label>
              {pick(locale, "Nouveau code de récupération", "New recovery code")}
            </label>
            <div className="code-box" aria-live="polite">
              {nextRecoveryCode}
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
            {pick(locale, "Aller à la connexion", "Go to sign in")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container center-card">
      <div className="card auth-card">
        <h1>{pick(locale, "Mot de passe oublié", "Forgot password")}</h1>
        <p className="muted small">
          {pick(
            locale,
            "Récupère l'accès à ton compte PulseJournal.",
            "Recover access to your PulseJournal account.",
          )}
        </p>

        <div
          className="row mt-2"
          role="tablist"
          aria-label={pick(locale, "Méthode de récupération", "Recovery method")}
        >
          {config.email_signup_enabled && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "email"}
              className={`btn btn-sm ${tab === "email" ? "btn-primary" : ""}`}
              style={{ flex: 1 }}
              onClick={() => selectTab("email")}
            >
              {pick(locale, "Par e-mail", "By email")}
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={tab === "recovery"}
            className={`btn btn-sm ${tab === "recovery" ? "btn-primary" : ""}`}
            style={{ flex: 1 }}
            onClick={() => selectTab("recovery")}
          >
            {pick(
              locale,
              "Code de récupération (identifiant)",
              "Recovery code (handle)",
            )}
          </button>
        </div>

        {error && (
          <div className="alert alert-error mt-2" role="alert">
            {error}
          </div>
        )}

        {tab === "email" && config.email_signup_enabled ? (
          emailSent ? (
            <div className="alert alert-ok mt-2" role="status">
              {pick(
                locale,
                "Si cette adresse correspond à un compte, un lien de réinitialisation vient d'être envoyé.",
                "If this address matches an account, a password reset link has been sent.",
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleEmailReset(e)}
              className="stack mt-2"
              noValidate
            >
              <div className="field">
                <label htmlFor="forgot-email">
                  {pick(locale, "Adresse e-mail", "Email address")}
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={emailBusy}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary full"
                disabled={emailBusy}
              >
                {emailBusy
                  ? pick(locale, "Envoi…", "Sending…")
                  : pick(
                      locale,
                      "Envoyer le lien de réinitialisation",
                      "Send reset link",
                    )}
              </button>
            </form>
          )
        ) : (
          <form
            onSubmit={(e) => void handleRecoveryReset(e)}
            className="stack mt-2"
            noValidate
          >
            <div className="field">
              <label htmlFor="recover-handle">
                {pick(locale, "Identifiant", "Handle")}
              </label>
              <input
                id="recover-handle"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="trader_pro"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                disabled={recoveryBusy}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="recover-code">
                {pick(locale, "Code de récupération", "Recovery code")}
              </label>
              <input
                id="recover-code"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="64 caractères hexadécimaux"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={recoveryBusy}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="recover-password">
                {pick(
                  locale,
                  "Nouveau mot de passe (12 caractères min.)",
                  "New password (12 chars min.)",
                )}
              </label>
              <PasswordInput
                id="recover-password"
                autoComplete="new-password"
                minLength={12}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={recoveryBusy}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="recover-confirm">
                {pick(locale, "Confirmer le mot de passe", "Confirm password")}
              </label>
              <PasswordInput
                id="recover-confirm"
                autoComplete="new-password"
                minLength={12}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={recoveryBusy}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary full"
              disabled={recoveryBusy}
            >
              {recoveryBusy
                ? pick(locale, "Réinitialisation…", "Resetting…")
                : pick(locale, "Réinitialiser le mot de passe", "Reset password")}
            </button>
          </form>
        )}

        <p className="muted small mt-2" style={{ textAlign: "center", marginBottom: 0 }}>
          <Link to="/connexion" className="link">
            {pick(locale, "Retour à la connexion", "Back to sign in")}
          </Link>
        </p>
      </div>
    </div>
  );
}
