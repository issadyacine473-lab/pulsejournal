import { Link } from "react-router-dom";
import { DraftNotice, Publisher } from "../../components/Publisher";
import { isCompany } from "../../lib/publisher";

export default function LegalPage() {
  return (
    <article className="container legal-doc">
      <h1>Mentions légales</h1>
      <p className="muted small">
        Conformément aux dispositions de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans
        l&apos;économie numérique (LCEN).
      </p>

      <DraftNotice />

      <h2>1. Éditeur du site</h2>
      {isCompany ? (
        <ul>
          <li>
            <strong>Éditeur</strong> : <Publisher field="name" />
          </li>
          <li>
            <strong>Forme juridique</strong> :{" "}
            <Publisher field="legalForm" />
          </li>
          <li>
            <strong>Adresse</strong> : <Publisher field="address" />
          </li>
          <li>
            <strong>SIRET</strong> : <Publisher field="siret" />
          </li>
          <li>
            <strong>Directeur de la publication</strong> :{" "}
            <Publisher field="director" />
          </li>
          <li>
            <strong>E-mail de contact</strong> :{" "}
            <Publisher field="email" />
          </li>
          <li>
            <strong>Téléphone</strong> : <Publisher field="phone" />
          </li>
        </ul>
      ) : (
        <>
          <ul>
            <li>
              <strong>Éditeur et responsable de la publication</strong> : <Publisher field="name" />,
              particulier
            </li>
            <li>
              <strong>E-mail de contact</strong> : <Publisher field="email" />
            </li>
          </ul>
          <p>
            PulseJournal est édité à titre non professionnel : le service est gratuit et rien n&apos;y
            est vendu. L&apos;adresse et le téléphone de l&apos;éditeur ne sont donc pas publiés, comme
            la LCEN le permet aux particuliers.
          </p>
        </>
      )}

      <h2>2. Hébergement et infrastructure</h2>
      <ul>
        <li>
          <strong>Hébergeur web</strong> : Cloudflare, Inc., 101 Townsend Street, San
          Francisco, CA 94107, États-Unis (cloudflare.com).
        </li>
        <li>
          <strong>Base de données, authentification et stockage</strong> : Supabase, région Union
          européenne (<code>eu-west-3</code> — Paris).
        </li>
      </ul>

      <h2>3. Propriété intellectuelle</h2>
      <p>
        L&apos;ensemble du contenu du site PulseJournal (structure, interface, textes, éléments
        graphiques, logos, icônes et code source) est la propriété exclusive de{" "}
        <Publisher field="name" />, sauf mention contraire.
        Toute reproduction, représentation, modification ou adaptation, totale ou partielle, par
        quelque procédé que ce soit, est interdite sans autorisation écrite préalable.
      </p>

      <h2>4. Données personnelles et conditions d&apos;utilisation</h2>
      <p>
        Pour en savoir plus sur l&apos;utilisation de tes données et tes droits RGPD, consulte la{" "}
        <Link to="/confidentialite" className="link">
          Politique de confidentialité
        </Link>{" "}
        ainsi que les{" "}
        <Link to="/cgu" className="link">
          Conditions Générales d&apos;Utilisation (CGU)
        </Link>
        .
      </p>
    </article>
  );
}
