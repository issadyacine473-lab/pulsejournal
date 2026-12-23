import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import { callEdge } from "../../lib/supabase";
import { pick, tr } from "../../lib/i18n";

interface FaqTopic {
  id: number;
  qFr: string;
  qEn: string;
  aFr: string;
  aEn: string;
}

const FAQ_TOPICS: FaqTopic[] = [
  {
    id: 0,
    qFr: "Comment gérer mes journaux de trading ?",
    qEn: "How do I manage my trading journals?",
    aFr: "Ouvre la page Journaux pour créer, renommer, changer la devise ou archiver tes journaux. Le plan Gratuit inclut 1 journal actif ; le plan Pro permet des journaux illimités.",
    aEn: "Open the Journals page to create, rename, change currency, or archive your journals. Free includes 1 active journal; Pro unlocks unlimited journals.",
  },
  {
    id: 1,
    qFr: "Comment créer ou modifier un trade clôturé ?",
    qEn: "How do I create or edit a closed trade?",
    aFr: "Clique sur « + Nouveau trade » dans le menu pour enregistrer un trade clôturé (symbole, sens, date, PnL, frais, prix d'entrée/sortie, risque, setup, émotions, erreurs et notes). Pour modifier ou supprimer un trade existant, ouvre-le depuis la page Trades.",
    aEn: "Click \"+ New trade\" in the sidebar to record a closed trade (symbol, side, date, PnL, fees, entry/exit prices, risk, setup, emotion, mistakes, and notes). To edit or delete an existing trade, open it from the Trades page.",
  },
  {
    id: 2,
    qFr: "Comment importer mes trades depuis un fichier CSV ?",
    qEn: "How do I import trades from a CSV file?",
    aFr: "Rends-toi dans Import CSV (inclus dans le plan Pro), sélectionne ton fichier CSV et ton journal de destination. PulseJournal détecte automatiquement les colonnes courantes ; tu peux ajuster le mappage et vérifier l'aperçu avant l'import par lots.",
    aEn: "Go to CSV Import (included in Pro), upload your CSV file, and pick a destination journal. PulseJournal auto-detects common headers; you can adjust the mapping and check the preview before batch importing.",
  },
  {
    id: 3,
    qFr: "Comment sauvegarder, exporter ou restaurer mes données ?",
    qEn: "How do I back up, export, or restore my data?",
    aFr: "Dans la page Compte, section Export et restauration, tu peux télécharger une sauvegarde complète en JSON (journaux, trades, modèles) ou un export CSV de tes trades. Tu peux aussi restaurer une sauvegarde JSON à tout moment.",
    aEn: "On the Account page under Export & restore, you can download a full JSON backup (journals, trades, templates) or a CSV export of your trades. You can also restore a JSON backup anytime.",
  },
  {
    id: 4,
    qFr: "Comment ajouter des captures d'écran à un trade ?",
    qEn: "How do I attach screenshots to a trade?",
    aFr: "Sur le formulaire d'un trade (plan Pro), tu peux téléverser une capture d'écran de ton graphique. Les fichiers sont stockés dans un espace privé lié à ton compte uniquement.",
    aEn: "Inside the trade form (Pro plan), you can upload a chart screenshot. Files are stored in a private bucket accessible only to your account.",
  },
  {
    id: 5,
    qFr: "Comment générer un rapport PDF mensuel ou annuel ?",
    qEn: "How do I generate a monthly or yearly PDF report?",
    aFr: "Ouvre la page Rapports PDF (plan Pro), choisis le type de période (mensuel ou annuel), le mois ou l'année et un journal optionnel. Le PDF est généré localement dans ton navigateur avec tes KPIs, ta répartition par setup et le détail des trades.",
    aEn: "Open PDF Reports (Pro plan), choose Monthly or Yearly, pick the period and an optional journal. The PDF is generated locally in your browser with KPIs, setup breakdown, and trades detail.",
  },
  {
    id: 6,
    qFr: "Comment lire et utiliser le tableau de bord ?",
    qEn: "How do I use the dashboard?",
    aFr: "Le Tableau de bord affiche tes KPIs clés (PnL net, winrate, profit factor, espérance, drawdown max, R moyen), ta courbe d'équité, le calendrier quotidien et la performance par setup. Filtre par journal ou période pour analyser tes résultats.",
    aEn: "The Dashboard displays your key KPIs (net PnL, winrate, profit factor, expectancy, max drawdown, average R), equity curve, daily calendar, and setup breakdown. Filter by journal or period to analyze results.",
  },
  {
    id: 7,
    qFr: "Comment filtrer et rechercher mes trades ?",
    qEn: "How do I filter and search my trades?",
    aFr: "Sur la page Trades, utilise les filtres par journal, sens, setup, recherche texte (symbole ou notes) et plage de dates pour retrouver rapidement une position ou un groupe de trades.",
    aEn: "On the Trades page, use filters for journal, side, setup, text search (symbol or notes), and date range to quickly find a position or group of trades.",
  },
  {
    id: 8,
    qFr: "À quoi servent les modèles de notes ?",
    qEn: "What are note templates used for?",
    aFr: "Crée des trames réutilisables dans la page Modèles (checklist d'entrée, revue émotionnelle, plan de gestion du risque). Tu peux ensuite les insérer en un clic lors de la saisie d'un trade.",
    aEn: "Create reusable templates on the Templates page (entry checklist, emotional review, risk plan). Insert them in one click when logging a trade.",
  },
  {
    id: 9,
    qFr: "Comment fonctionne la conversion de devises ?",
    qEn: "How does currency conversion work?",
    aFr: "Chaque journal possède sa propre devise. Dans ton Compte, choisis ta devise d'affichage globale (EUR, USD, GBP, CHF, CAD, JPY). Lorsque tu consultes plusieurs journaux ensemble, les montants sont convertis automatiquement via les taux de référence mis en cache.",
    aEn: "Each journal has its own currency. In your Account settings, choose your global display currency (EUR, USD, GBP, CHF, CAD, JPY). When viewing multiple journals together, amounts are automatically converted using cached reference rates.",
  },
  {
    id: 10,
    qFr: "Mot de passe oublié et problèmes de connexion",
    qEn: "Forgot password and sign-in issues",
    aFr: "Si tu utilises un compte e-mail/mot de passe, clique sur « Mot de passe oublié » depuis la page Connexion pour réinitialiser ton accès. Si tu utilises un fournisseur OAuth (Google, GitHub, Apple, Microsoft), reconnecte-toi via ce même bouton.",
    aEn: "If you use email/password sign-in, click \"Forgot password\" on the Sign in page to reset access. If you use an OAuth provider (Google, GitHub, Apple, Microsoft), sign in with that same provider button.",
  },
  {
    id: 11,
    qFr: "Confidentialité et suppression de mon compte",
    qEn: "Privacy and deleting my account",
    aFr: "Tes trades et captures sont strictement privés (RLS activée, zéro cookies publicitaires). Tu peux supprimer définitivement ton compte et toutes tes données depuis Compte > Zone de danger.",
    aEn: "Your trades and screenshots are strictly private (RLS enabled, zero ad cookies). You can permanently delete your account and all data from Account > Danger zone.",
  },
  {
    id: 12,
    qFr: "Comment changer la langue, l'avatar ou réduire les animations ?",
    qEn: "How do I change language, avatar, or reduce motion?",
    aFr: "Ouvre la page Compte > Profil et préférences pour basculer entre Français et English, définir une URL d'avatar et activer l'option « Réduire les animations ».",
    aEn: "Open Account > Profile & preferences to switch between French and English, set an avatar URL, and enable the \"Reduce motion\" option.",
  },
  {
    id: 13,
    qFr: "Comment fonctionne l'abonnement Pro et la facturation ?",
    qEn: "How do Pro subscription and billing work?",
    aFr: "Le plan Gratuit permet 1 journal et 30 trades par mois. Le plan Pro débloque tout (journaux/trades illimités, import CSV, captures, rapports PDF). Tu peux passer Pro ou gérer/annuler ton abonnement à tout moment depuis Compte > Abonnement.",
    aEn: "The Free plan includes 1 journal and 30 trades per month. Pro unlocks everything (unlimited journals/trades, CSV import, screenshots, PDF reports). You can upgrade or manage/cancel anytime from Account > Subscription.",
  },
  {
    id: 14,
    qFr: "Connexion avec Google, GitHub, Apple ou Microsoft",
    qEn: "Sign-in with Google, GitHub, Apple, or Microsoft",
    aFr: "PulseJournal prend en charge la connexion sécurisée OAuth (PKCE) via les fournisseurs activés sur l'écran de connexion. Utilise toujours le même fournisseur pour retrouver le même compte et tes journaux.",
    aEn: "PulseJournal supports secure OAuth (PKCE) sign-in via the providers enabled on the login screen. Always use the same provider to access the same account and journals.",
  },
];

export default function HelpPage() {
  const { session, mistralOnline, locale } = useApp();
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [matchedTopic, setMatchedTopic] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || !session?.access_token) return;
    setAsking(true);
    setError("");
    setFeedback("");
    setMatchedTopic(null);

    try {
      const res = await callEdge<{ topic?: number; error?: string }>(
        "pulse-services",
        { action: "help", question: trimmed },
        session.access_token,
      );

      if (!res.ok) {
        if (res.data?.error === "private") {
          setError(
            pick(
              locale,
              "Évite d'inclure un e-mail, une URL, un code long ou une série de chiffres dans ta question.",
              "Avoid including emails, URLs, long tokens, or long digit sequences in your question.",
            ),
          );
        } else if (res.data?.error === "limit") {
          setError(
            pick(
              locale,
              "Trop de questions envoyées. Réessaie dans quelques minutes.",
              "Too many questions sent. Please try again in a few minutes.",
            ),
          );
        } else if (res.data?.error === "offline") {
          setError(
            pick(
              locale,
              "L'assistant est hors ligne. Parcours la FAQ ci-dessous.",
              "The assistant is offline. Browse the FAQ below.",
            ),
          );
        } else {
          setError(tr(locale, "error_generic"));
        }
        return;
      }

      const topicId = res.data?.topic;
      if (typeof topicId === "number" && topicId >= 0 && topicId < FAQ_TOPICS.length) {
        setMatchedTopic(topicId);
      } else {
        setFeedback(
          pick(
            locale,
            "Cette question ne semble pas porter sur l'utilisation de PulseJournal (l'assistant ne donne pas de conseils de trading). Consulte la FAQ ci-dessous.",
            "This question doesn't appear to be about using PulseJournal (the assistant doesn't give trading advice). Check the FAQ below.",
          ),
        );
      }
    } catch {
      setError(tr(locale, "error_generic"));
    } finally {
      setAsking(false);
    }
  };

  const matched =
    matchedTopic !== null
      ? FAQ_TOPICS.find((t) => t.id === matchedTopic) ?? null
      : null;

  return (
    <div className="stack">
      <div>
        <h1>{tr(locale, "nav_help")}</h1>
        <p className="muted small">
          {pick(
            locale,
            "Trouve rapidement une réponse sur l'utilisation de PulseJournal.",
            "Quickly find answers about using PulseJournal.",
          )}
        </p>
      </div>

      {mistralOnline ? (
        <form className="card stack" onSubmit={handleAsk}>
          <div className="row-between">
            <h3>{pick(locale, "Poser une question", "Ask a question")}</h3>
            <span className="chip">{pick(locale, "Assistant IA en ligne", "AI assistant online")}</span>
          </div>
          <div className="field">
            <label htmlFor="help-q">
              {pick(
                locale,
                "Décris ton besoin logiciel (max 250 caractères, sans données personnelles)",
                "Describe your software question (max 250 chars, no personal data)",
              )}
            </label>
            <input
              id="help-q"
              type="text"
              maxLength={250}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={pick(
                locale,
                "Ex. Comment importer un fichier CSV ?",
                "e.g. How do I import a CSV file?",
              )}
            />
          </div>
          <div className="row-between">
            <span className="muted tiny">{question.length} / 250</span>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={asking || !question.trim()}
            >
              {asking
                ? pick(locale, "Recherche…", "Searching…")
                : pick(locale, "Trouver la réponse", "Find answer")}
            </button>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {feedback && (
            <div className="alert alert-warn" role="status">
              {feedback}
            </div>
          )}
          {matched && (
            <div className="alert alert-ok stack" style={{ gap: "0.4rem" }}>
              <strong>{pick(locale, matched.qFr, matched.qEn)}</strong>
              <span>{pick(locale, matched.aFr, matched.aEn)}</span>
            </div>
          )}
        </form>
      ) : (
        <div className="alert">
          {pick(
            locale,
            "L'assistant IA n'est pas activé actuellement — la FAQ complète est disponible directement ci-dessous.",
            "The AI assistant is currently offline — the full FAQ is available directly below.",
          )}
        </div>
      )}

      <div className="card">
        <h3>{pick(locale, "Questions fréquentes (FAQ)", "Frequently asked questions (FAQ)")}</h3>
        <div>
          {FAQ_TOPICS.map((topic) => (
            <details
              key={topic.id}
              className="faq-item"
              open={matchedTopic === topic.id}
            >
              <summary>{pick(locale, topic.qFr, topic.qEn)}</summary>
              <p>{pick(locale, topic.aFr, topic.aEn)}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
