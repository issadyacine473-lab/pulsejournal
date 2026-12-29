import { Link } from "react-router-dom";
import { DraftNotice, Publisher } from "../../components/Publisher";
import { isCompany } from "../../lib/publisher";

export default function TermsPage() {
  return (
    <article className="container legal-doc">
      <h1>Conditions Générales d&apos;Utilisation (CGU)</h1>
      <p className="muted small">Dernière mise à jour : <Publisher field="updated" /></p>

      <DraftNotice />

      <h2>1. Éditeur et objet</h2>
      <p>
        Le service <strong>PulseJournal</strong> est édité par{" "}
        <Publisher field="name" />
        {isCompany ? (
          <>
            , domicilié à <Publisher field="address" />, immatriculé sous le numéro SIRET{" "}
            <Publisher field="siret" />
          </>
        ) : (
          ", particulier, à titre non professionnel"
        )}{" "}
        (contact :{" "}
        <Publisher field="email" />).
      </p>
      <p>
        PulseJournal est une application web privée de journalisation et d&apos;analyse personnelle
        d&apos;opérations de trading. Les présentes Conditions Générales d&apos;Utilisation ont pour
        objet de définir les modalités d&apos;accès et d&apos;utilisation du service par tout
        utilisateur inscrit ou visiteur. PulseJournal ne fournit aucun conseil en investissement,
        recommandation financière ou service d&apos;exécution d&apos;ordres.
      </p>

      <h2>2. Accès au service et création de compte</h2>
      <p>
        L&apos;accès aux fonctionnalités personnelles nécessite la création d&apos;un compte
        utilisateur via l&apos;un des fournisseurs d&apos;authentification OAuth disponibles
        (Google, GitHub, Apple, Microsoft) ou par identifiant et mot de passe lorsque cette option
        est activée.
      </p>
      <ul>
        <li>
          Tu t&apos;engages à fournir des informations exactes et à préserver la confidentialité de
          tes accès.
        </li>
        <li>
          Toute action effectuée depuis ton compte est réputée réalisée sous ta responsabilité.
        </li>
        <li>
          Tu peux demander la suppression complète de ton compte à tout moment depuis{" "}
          <Link to="/app/compte" className="link">
            /app/compte
          </Link>
          .
        </li>
      </ul>

      <h2>3. Offres</h2>
      {isCompany ? (
        <>
          <p>PulseJournal propose deux niveaux d&apos;accès :</p>
          <ul>
            <li>
              <strong>Offre Gratuite (0 €/mois)</strong> : 1 journal actif, jusqu&apos;à 30 trades par
              mois, accès aux statistiques complètes et à l&apos;export des données au format JSON/CSV.
            </li>
            <li>
              <strong>Offre Pro (5 €/mois)</strong> : essai gratuit de 7 jours (lorsque la facturation
              est activée), journaux et trades illimités, captures d&apos;écran privées stockées de
              manière chiffrée, import CSV assisté et génération de rapports PDF mensuels ou annuels.
            </li>
          </ul>
          <p>
            Les paiements sont traités de façon sécurisée par Stripe. L&apos;abonnement Pro est
            reconduit mensuellement sans engagement de durée. Tu peux résilier à tout moment via le
            portail client accessible depuis la page Compte ; la résiliation prend effet à l&apos;issue
            de la période de facturation en cours, sans perte des données existantes.
          </p>
        </>
      ) : (
        <p>
          PulseJournal est actuellement gratuit : toutes les fonctionnalités sont accessibles sans
          paiement et aucun moyen de paiement n&apos;est demandé. Si une offre payante est proposée
          plus tard, elle fera l&apos;objet de nouvelles conditions et rien ne sera facturé sans ton
          accord explicite.
        </p>
      )}

      <h2>4. Propriété intellectuelle</h2>
      <p>
        L&apos;ensemble des éléments composant PulseJournal (interface, code source, graphismes,
        textes, logo et marque) est protégé par les lois françaises et internationales relatives à
        la propriété intellectuelle et demeure la propriété exclusive de{" "}
        <Publisher field="name" /> ou de ses concédants.
      </p>
      <p>
        Tu conserves l&apos;entière propriété des données que tu saisis ou importes dans ton
        journal (trades, notes, captures d&apos;écran). Tu accordes uniquement à l&apos;éditeur une
        licence technique strictement limitée à l&apos;hébergement, la sauvegarde et l&apos;affichage
        de ces contenus dans ton espace privé.
      </p>

      <h2>5. Données personnelles</h2>
      <p>
        Le traitement de tes données personnelles est détaillé dans la{" "}
        <Link to="/confidentialite" className="link">
          Politique de confidentialité
        </Link>
        , conforme au Règlement Général sur la Protection des Données (RGPD).
      </p>

      <h2>6. Responsabilité</h2>
      <p>
        PulseJournal est fourni « en l&apos;état ». L&apos;éditeur s&apos;efforce d&apos;assurer la
        continuité, la sécurité et l&apos;exactitude technique du service, sans pouvoir garantir
        une disponibilité ininterrompue ni l&apos;absence totale d&apos;erreurs.
      </p>
      <p>
        Les calculs statistiques, taux de change indicatifs et rapports PDF sont fournis à titre
        informatif. Tu demeures seul responsable de tes décisions financières, de la vérification
        de tes relevés officiels de courtier et de la conservation d&apos;une copie de sauvegarde
        de tes exports.
      </p>

      <h2>7. Droit applicable et juridiction compétente</h2>
      <p>
        Les présentes CGU sont soumises au <strong>droit français</strong>. En cas de litige, les
        parties s&apos;efforceront de trouver une solution amiable avant toute action judiciaire. À
        défaut d&apos;accord amiable, les tribunaux français compétents seront saisis, sous réserve
        des dispositions impératives protectrices des consommateurs.
      </p>

      <h2>8. Contact</h2>
      <p>
        Pour toute question relative aux présentes CGU ou au fonctionnement du service, tu peux
        écrire à <Publisher field="email" />
        {isCompany && (
          <>
            {" "}
            ou par courrier à <Publisher field="name" /> — <Publisher field="address" />
          </>
        )}
        .
      </p>
    </article>
  );
}
