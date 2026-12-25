import { isPublisherComplete, PUBLISHER } from "../lib/publisher";

const PLACEHOLDERS: Record<keyof typeof PUBLISHER, string> = {
  name: "[NOM DE L'ÉDITEUR]",
  legalForm: "[FORME JURIDIQUE]",
  address: "[ADRESSE]",
  siret: "[SIRET]",
  director: "[DIRECTEUR DE PUBLICATION]",
  email: "[E-MAIL DE CONTACT]",
  phone: "[TÉLÉPHONE]",
  updated: "[DATE]",
};

export function Publisher({ field }: { field: keyof typeof PUBLISHER }) {
  const value = PUBLISHER[field];
  return value ? <>{value}</> : <span className="placeholder-tag">{PLACEHOLDERS[field]}</span>;
}

export function DraftNotice() {
  if (isPublisherComplete) return null;
  return (
    <div className="alert alert-warn mt-2">
      Document modèle à personnaliser : remplace les mentions surlignées avant la mise en ligne
      publique.
    </div>
  );
}
