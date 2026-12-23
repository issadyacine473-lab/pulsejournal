# PulseJournal (sauvegarde)

Ce dépôt privé sauvegarde l'état du backend Supabase et un snapshot du build publié sur [https://pulsejournal-app.netlify.app](https://pulsejournal-app.netlify.app).

> **Note importante :** le code source React/TypeScript du frontend n'est **pas** présent ici. Il n'était disponible ni sur GitHub ni via Netlify (seuls les fichiers compilés minifiés sont servis). Tant que le code source n'est pas ajouté dans ce dépôt, **ne relie pas** directement le site Netlify à ce dépôt sans configurer le build et les en-têtes/redirections (`_headers`, `_redirects`), sinon la CSP et le routage SPA seraient cassés.

## Structure

- `supabase/migrations/` : les 7 migrations SQL présentes sur le projet Supabase `zdkjbcjrmxgtuaxqmgxs` (`PulseJournal`), incluant la migration de durcissement `20261223190449_pj_hardening.sql`.
- `supabase/functions/cobalt-account/index.ts` : Edge Function de gestion de compte (`create`, `recover`, `delete`), version 3 avec limitation du nombre de tentatives sur la suppression (`verify_jwt = false`).
- `supabase/functions/pulse-services/index.ts` : Edge Function d'assistance (Mistral) et de supervision staff (`verify_jwt = false`).
- `site-snapshot/` : copie des fichiers compilés actuellement servis sur Netlify (`index.html`, `manifest.webmanifest`, icônes et `assets/`).

## Prochaines étapes

1. Ajouter le code source frontend (avec `netlify.toml` / `_headers` / `_redirects`) dans ce dépôt.
2. Connecter Netlify à ce dépôt pour activer le déploiement continu.
3. Migrer les captures d'écran de `cobalt_log.entry` vers Supabase Storage.
4. Améliorer le chargement paresseux des modules (`notes`, `supabase`) et déplacer `<meta charset>` en tête du `<head>`.
