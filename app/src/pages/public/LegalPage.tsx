import { Link } from "react-router-dom";

export default function LegalPage() {
  return (
    <article className="container legal-doc">
      <h1>Mentions légales</h1>
      <p className="muted small">
        Conformément aux dispositions de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans
        l&apos;économie numérique (LCEN).
      </p>

      <div className="alert alert-warn mt-2">
        Document modèle à personnaliser : remplace les mentions surlignées avant la mise en ligne
        publique.
      </div>

      <h2>1. Éditeur du site</h2>
      <ul>
        <li>
          <strong>Éditeur</strong> : <span className="placeholder-tag">[NOM DE L&apos;ÉDITEUR]</span>
        </li>
        <li>
          <strong>Forme juridique</strong> :{" "}
          <span className="placeholder-tag">[FORME JURIDIQUE]</span>
        </li>
        <li>
          <strong>Adresse</strong> : <span className="placeholder-tag">[ADRESSE]</span>
        </li>
        <li>
          <strong>SIRET</strong> : <span className="placeholder-tag">[SIRET]</span>
        </li>
        <li>
          <strong>Directeur de la publication</strong> :{" "}
          <span className="placeholder-tag">[DIRECTEUR DE PUBLICATION]</span>
        </li>
        <li>
          <strong>E-mail de contact</strong> :{" "}
          <span className="placeholder-tag">[E-MAIL DE CONTACT]</span>
        </li>
      </ul>

      <h2>2. Hébergement et infrastructure</h2>
      <ul>
        <li>
          <strong>Hébergeur web</strong> : Netlify Inc., 44 Montgomery Street, Suite 300, San
          Francisco, CA 94104, États-Unis.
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
        <span className="placeholder-tag">[NOM DE L&apos;ÉDITEUR]</span>, sauf mention contraire.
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
