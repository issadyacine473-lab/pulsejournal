import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PasswordInput } from "../../components/PasswordInput";
import { useApp } from "../../context/AppContext";
import { supabase } from "../../lib/supabase";
import { pick } from "../../lib/i18n";

function isPasswordTooLong(pwd: string): boolean {
  return new TextEncoder().encode(pwd).length > 72;
}

export default function ResetPasswordPage() {
  const { session, locale } = useApp();

  const [recoveryReady, setRecoveryReady] = useState(false);
  const [checkedSession, setCheckedSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || nextSession) {
        setRecoveryReady(true);
        setCheckedSession(true);
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        setRecoveryReady(true);
      }
      setCheckedSession(true);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const hasSession = recoveryReady || Boolean(session);
  const isChecking = !checkedSession && !hasSession;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 12) {
      setError(
        pick(
          locale,
          "Le mot de passe doit contenir au moins 12 caractères.",
          "Password must be at least 12 characters long.",
        ),
      );
      return;
    }
    if (isPasswordTooLong(password)) {
      setError(
        pick(
          locale,
          "Le mot de passe est trop long (72 octets maximum).",
          "Password is too long (maximum 72 bytes).",
        ),
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        pick(
          locale,
          "Les mots de passe ne correspondent pas.",
          "Passwords do not match.",
        ),
      );
      return;
    }

    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (updateError) {
      const m = updateError.message.toLowerCase();
      if (m.includes("same password") || m.includes("should be different")) {
        setError(
          pick(
            locale,
            "Le nouveau mot de passe doit être différent de l'ancien.",
            "The new password must be different from your previous password.",
          ),
        );
      } else {
        setError(
          pick(
            locale,
            "Impossible de mettre à jour le mot de passe. Le lien a peut-être expiré.",
            "Unable to update password. The link may have expired.",
          ),
        );
      }
      return;
    }

    setPassword("");
    setConfirmPassword("");
    setDone(true);
  }

  return (
    <div className="container center-card">
      <div className="card auth-card">
        <h1>{pick(locale, "Nouveau mot de passe", "New password")}</h1>

        {isChecking ? (
          <p className="muted small mt-2">
            {pick(locale, "Vérification du lien…", "Checking link…")}
          </p>
        ) : done ? (
          <div className="stack mt-2">
            <div className="alert alert-ok" role="status">
              {pick(
                locale,
                "Ton mot de passe a été mis à jour avec succès.",
                "Your password has been updated successfully.",
              )}
            </div>
            <Link to="/app" className="btn btn-primary full">
              {pick(locale, "Accéder à l'application", "Go to app")}
            </Link>
          </div>
        ) : !hasSession ? (
          <div className="stack mt-2">
            <div className="alert alert-warn" role="alert">
              {pick(
                locale,
                "Ce lien de réinitialisation est invalide ou a expiré. Demande un nouveau lien pour continuer.",
                "This reset link is invalid or has expired. Request a new link to continue.",
              )}
            </div>
            <Link to="/mot-de-passe-oublie" className="btn btn-primary full">
              {pick(locale, "Demander un nouveau lien", "Request a new link")}
            </Link>
            <Link to="/connexion" className="btn full">
              {pick(locale, "Retour à la connexion", "Back to sign in")}
            </Link>
          </div>
        ) : (
          <>
            <p className="muted small">
              {pick(
                locale,
                "Choisis un nouveau mot de passe d'au moins 12 caractères.",
                "Choose a new password with at least 12 characters.",
              )}
            </p>

            {error && (
              <div className="alert alert-error mt-2" role="alert">
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="stack mt-2"
              noValidate
            >
              <div className="field">
                <label htmlFor="reset-password">
                  {pick(
                    locale,
                    "Nouveau mot de passe (12 caractères min.)",
                    "New password (12 chars min.)",
                  )}
                </label>
                <PasswordInput
                  id="reset-password"
                  autoComplete="new-password"
                  minLength={12}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="reset-confirm">
                  {pick(locale, "Confirmer le mot de passe", "Confirm password")}
                </label>
                <PasswordInput
                  id="reset-confirm"
                  autoComplete="new-password"
                  minLength={12}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={busy}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary full" disabled={busy}>
                {busy
                  ? pick(locale, "Mise à jour…", "Updating…")
                  : pick(locale, "Enregistrer le mot de passe", "Save password")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
