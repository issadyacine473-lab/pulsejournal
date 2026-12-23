import { Link } from "react-router-dom";

export default function PrivacyPage() {
  return (
    <article className="container legal-doc">
      <h1>Politique de confidentialité (RGPD)</h1>
      <p className="muted small">Dernière mise à jour : à compléter avant mise en production.</p>

      <div className="alert alert-warn mt-2">
        Document modèle à personnaliser : remplace les mentions surlignées avant la mise en ligne
        publique.
      </div>

      <h2>1. Responsable du traitement</h2>
      <p>
        Les données personnelles collectées sur PulseJournal sont traitées par{" "}
        <span className="placeholder-tag">[NOM DE L&apos;ÉDITEUR]</span>, domicilié à{" "}
        <span className="placeholder-tag">[ADRESSE]</span> (SIRET :{" "}
        <span className="placeholder-tag">[SIRET]</span>).
      </p>
      <p>
        Pour toute demande liée à tes données personnelles, tu peux contacter :{" "}
        <span className="placeholder-tag">[E-MAIL DE CONTACT]</span>.
      </p>

      <h2>2. Données collectées et finalités</h2>
      <ul>
        <li>
          <strong>Compte et authentification</strong> : adresse e-mail, nom d&apos;affichage,
          avatar éventuel et identifiant fournisseur OAuth afin de créer et sécuriser ton accès.
        </li>
        <li>
          <strong>Données de journalisation</strong> : journaux, trades, notes, modèles et captures
          d&apos;écran privées saisis volontairement, accessibles exclusivement par ton compte grâce
          au cloisonnement par sécurité au niveau ligne (RLS).
        </li>
        <li>
          <strong>Facturation (si activée)</strong> : identifiant client Stripe, statut et période
          d&apos;abonnement. Les coordonnées bancaires ne transitent jamais par nos serveurs.
        </li>
        <li>
          <strong>Préférences</strong> : langue d&apos;interface, devise de référence et réduction
          des animations.
        </li>
      </ul>

      <h2>3. Sous-traitants et transferts</h2>
      <p>
        Pour faire fonctionner PulseJournal, nous faisons appel aux sous-traitants techniques
        suivants, chacun limité au strict nécessaire :
      </p>
      <ul>
        <li>
          <strong>Supabase</strong> (Union européenne, région <code>eu-west-3</code>) — base de
          données PostgreSQL, authentification et stockage chiffré des captures d&apos;écran
          privées.
        </li>
        <li>
          <strong>Netlify</strong> — hébergement statique de l&apos;application web et réseau de
          diffusion (CDN).
        </li>
        <li>
          <strong>Stripe</strong> — gestion des paiements, de la facturation et du portail client
          (uniquement lorsque le paiement Pro est activé).
        </li>
        <li>
          <strong>Mistral AI</strong> — assistant d&apos;aide à l&apos;utilisation du logiciel
          uniquement ; aucune donnée de trading n&apos;est transmise à ce service.
        </li>
        <li>
          <strong>Frankfurter</strong> — récupération des taux de change de référence entre
          devises (requêtes techniques sans données personnelles ni identifiants de trades).
        </li>
      </ul>

      <h2>4. Mesure d&apos;audience interne sans cookies</h2>
      <p>
        PulseJournal utilise une mesure d&apos;audience interne strictement respectueuse de la vie
        privée :
      </p>
      <ul>
        <li>Aucun cookie publicitaire ni traceur tiers n&apos;est déposé.</li>
        <li>
          Un identifiant de session temporaire et anonyme est stocké uniquement dans{" "}
          <code>sessionStorage</code> et disparaît à la fermeture de l&apos;onglet.
        </li>
        <li>Aucune publicité ciblée ni revente de données n&apos;est pratiquée.</li>
        <li>
          Les événements techniques de navigation sont automatiquement{" "}
          <strong>purgés après 90 jours</strong>.
        </li>
      </ul>

      <h2>5. Durée de conservation</h2>
      <ul>
        <li>
          <strong>Données du compte et des journaux</strong> : conservées tant que ton compte est
          actif, et supprimées immédiatement lorsque tu effaces ton compte.
        </li>
        <li>
          <strong>Événements d&apos;audience interne</strong> : purge automatique au bout de 90
          jours.
        </li>
        <li>
          <strong>Données de facturation</strong> : conservées par Stripe et l&apos;éditeur selon
          les obligations légales et comptables applicables.
        </li>
      </ul>

      <h2>6. Tes droits RGPD</h2>
      <p>Conformément au RGPD et à la loi Informatique et Libertés, tu disposes des droits suivants :</p>
      <ul>
        <li>
          <strong>Droit d&apos;accès et de rectification</strong> : consulte et modifie tes
          informations directement depuis ton espace personnel.
        </li>
        <li>
          <strong>Droit à l&apos;effacement</strong> : supprime directement ton compte et toutes
          tes données associées depuis{" "}
          <Link to="/app/compte" className="link">
            /app/compte
          </Link>
          .
        </li>
        <li>
          <strong>Droit à la portabilité</strong> : exporte l&apos;intégralité de tes journaux et
          trades aux formats JSON ou CSV à tout moment.
        </li>
        <li>
          <strong>Droit d&apos;opposition et de limitation</strong> : contacte{" "}
          <span className="placeholder-tag">[E-MAIL DE CONTACT]</span> pour toute demande
          spécifique.
        </li>
        <li>
          <strong>Droit de réclamation</strong> : si tu estimes que tes droits ne sont pas
          respectés, tu peux introduire une réclamation auprès de la{" "}
          <strong>CNIL</strong> (Commission Nationale de l&apos;Informatique et des Libertés —
          cnil.fr).
        </li>
      </ul>

      <h2>7. Sécurité</h2>
      <p>
        Les échanges sont chiffrés via HTTPS/TLS. Les captures d&apos;écran privées sont stockées
        dans un bucket privé et servies via des liens signés à durée limitée. L&apos;accès aux
        lignes de base de données est restreint par des politiques d&apos;isolation strictes par
        utilisateur.
      </p>
    </article>
  );
}
