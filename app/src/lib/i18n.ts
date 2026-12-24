export type Locale = "fr" | "en";

const dict: Record<Locale, Record<string, string>> = {
  fr: {
    brand: "PulseJournal",
    nav_pricing: "Tarifs",
    nav_login: "Connexion",
    nav_signup: "Créer un compte",
    nav_open_app: "Ouvrir l'app",
    nav_dashboard: "Tableau de bord",
    nav_trades: "Trades",
    nav_new_trade: "Nouveau trade",
    nav_journals: "Journaux",
    nav_templates: "Modèles",
    nav_import: "Import CSV",
    nav_reports: "Rapports PDF",
    nav_account: "Compte",
    nav_help: "Aide",
    nav_admin: "Admin",
    nav_logout: "Déconnexion",
    footer_terms: "CGU",
    footer_privacy: "Confidentialité",
    footer_legal: "Mentions légales",
    footer_pricing: "Tarifs",
    footer_tagline: "Journal de trading privé, sans cookies publicitaires.",
    plan_limit_msg:
      "Limite du plan Gratuit atteinte (1 journal, 30 trades/mois, captures réservées à Pro).",
    upgrade_cta: "Passer Pro — 5 €/mois",
    loading: "Chargement…",
    save: "Enregistrer",
    cancel: "Annuler",
    delete: "Supprimer",
    edit: "Modifier",
    back: "Retour",
    error_generic: "Une erreur est survenue. Réessaie dans un instant.",
    saved: "Enregistré.",
    pro_badge: "PRO",
    free_badge: "GRATUIT",
  },
  en: {
    brand: "PulseJournal",
    nav_pricing: "Pricing",
    nav_login: "Sign in",
    nav_signup: "Sign up",
    nav_open_app: "Open app",
    nav_dashboard: "Dashboard",
    nav_trades: "Trades",
    nav_new_trade: "New trade",
    nav_journals: "Journals",
    nav_templates: "Templates",
    nav_import: "CSV Import",
    nav_reports: "PDF Reports",
    nav_account: "Account",
    nav_help: "Help",
    nav_admin: "Admin",
    nav_logout: "Sign out",
    footer_terms: "Terms",
    footer_privacy: "Privacy",
    footer_legal: "Legal notice",
    footer_pricing: "Pricing",
    footer_tagline: "Private trading journal, zero ad cookies.",
    plan_limit_msg:
      "Free plan limit reached (1 journal, 30 trades/month, screenshots require Pro).",
    upgrade_cta: "Upgrade to Pro — €5/mo",
    loading: "Loading…",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    back: "Back",
    error_generic: "Something went wrong. Please try again.",
    saved: "Saved.",
    pro_badge: "PRO",
    free_badge: "FREE",
  },
};

export function tr(locale: Locale, key: string): string {
  return dict[locale]?.[key] ?? dict.fr[key] ?? key;
}

export function pick(locale: Locale, fr: string, en: string): string {
  return locale === "en" ? en : fr;
}
