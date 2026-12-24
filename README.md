# PulseJournal — SaaS Journal de Trading

Application SaaS complète (React 18 + Vite + TypeScript + Supabase + Stripe) déployée sur Cloudflare Workers : **[https://pulsejournal.issadyacine473.workers.dev](https://pulsejournal.issadyacine473.workers.dev)**. L'ancienne adresse Netlify (`pulsejournal-app.netlify.app`) sert encore la version d'avant la refonte.

## Architecture du dépôt

- `app/` — Frontend complet React 18 + Vite + TypeScript :
  - Pages publiques : landing (`/`), tarifs (`/tarifs`), CGU (`/cgu`), politique de confidentialité RGPD (`/confidentialite`), mentions légales (`/mentions-legales`), SEO (`robots.txt`, `sitemap.xml`, OpenGraph, PWA).
  - Authentification : OAuth dynamique Google, GitHub, Apple et Microsoft (`/connexion`), création de compte e-mail ou identifiant privé avec code de récupération (`/inscription`), mot de passe oublié (`/mot-de-passe-oublie`), réinitialisation (`/reinitialiser`).
  - Application (`/app/*`) : tableau de bord analytique (P&L net, winrate, espérance, profit factor, drawdown max, R moyen, courbe d'équité, calendrier mensuel, performance par setup, conversion multi-devises Frankfurter), liste et filtres de trades, formulaire complet avec compression WebP vers Supabase Storage privé (`screenshots`), multi-journaux, modèles de notes, import CSV assisté (Pro), rapports PDF mensuels/annuels (Pro), gestion du compte/export/restauration/suppression RGPD, aide IA Mistral + FAQ locale, console d'administration (`/admin`).
  - Suivi interne sans cookies (`track_event` : pages vues + erreurs globales & `ErrorBoundary`).
  - Configuration Netlify : `app/netlify.toml`, `app/public/_headers` (CSP stricte, HSTS preload, cache immuable sur `/assets/*`).
- `supabase/migrations/` — Toutes les migrations SQL appliquées sur le projet Supabase `zdkjbcjrmxgtuaxqmgxs` (`PulseJournal`, région UE `eu-west-3`), y compris `saas_core` et `saas_advisor_fixes`.
- `supabase/functions/` — Les 4 Edge Functions déployées (`verify_jwt = false`, validation JWT interne + rejet des sessions anonymes) :
  - `billing` : création de session Stripe Checkout (5 €/mois, essai 7 jours) et portail client Stripe.
  - `stripe-webhook` : synchronisation signée (SubtleCrypto) des abonnements Stripe vers `public.subscriptions`.
  - `cobalt-account` (v4) : création/récupération de compte par identifiant et suppression complète du compte (annulation Stripe + purge Storage `screenshots` + suppression Auth).
  - `pulse-services` (v3) : assistant d'aide Mistral (15 rubriques) et vue d'ensemble staff (`pj_admin_overview` + 20 dernières erreurs).
- `site-snapshot/` — Sauvegarde de l'ancien build statique initial avant refonte SaaS.

## Développement local

```bash
cd app
npm install
npm run dev
```

Build de production :

```bash
cd app
npx tsc --noEmit
npm run build
```

Mise en ligne sur Cloudflare (jeton avec le modèle « Edit Cloudflare Workers » dans `CLOUDFLARE_API_TOKEN`) :

```bash
cd app
npm run deploy:cloudflare
```

## Activation Phase 2 (paiements, e-mails transactionnels, Apple/Microsoft, domaine)

Les fonctionnalités nécessitant des clés externes sont pilotées sans redéploiement via la table `public.app_config` (`billing_enabled`, `email_signup_enabled`) et la détection dynamique des providers OAuth Supabase :

1. **Stripe (Pro à 5 €/mois + 7 jours d'essai)** : configurer `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` et `STRIPE_WEBHOOK_SECRET` dans les secrets Edge Functions Supabase, pointer le webhook Stripe sur `https://zdkjbcjrmxgtuaxqmgxs.supabase.co/functions/v1/stripe-webhook`, puis passer `app_config.billing_enabled` à `true`.
2. **Inscription & reset par e-mail (SMTP Resend)** : configurer le SMTP personnalisé dans Supabase Auth, vérifier les URLs de redirection (`/connexion`, `/reinitialiser`), puis passer `app_config.email_signup_enabled` à `true`.
3. **Apple & Microsoft OAuth** : activer les providers `apple` et `azure` dans Supabase Auth ; les boutons apparaissent automatiquement sur `/connexion` et `/inscription`.
4. **Mentions légales** : remplacer les balises `[NOM DE L'ÉDITEUR]`, `[FORME JURIDIQUE]`, `[ADRESSE]`, `[SIRET]`, `[DIRECTEUR DE PUBLICATION]` et `[E-MAIL DE CONTACT]` dans `app/src/pages/public/{TermsPage,PrivacyPage,LegalPage}.tsx`.
