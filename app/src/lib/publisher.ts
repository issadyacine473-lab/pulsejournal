/**
 * Publisher details shown on the legal pages. Fill them in here only: while a value is
 * empty, the pages show a highlighted placeholder and a warning.
 *
 * Without a SIRET the pages describe an individual who sells nothing: only the name and
 * the email are needed. Fill in everything before enabling paid plans.
 */
export const PUBLISHER = {
  name: "Yacine Issad",
  legalForm: "",
  address: "",
  siret: "",
  director: "",
  email: "issadyacine17@gmail.com",
  phone: "",
  /** Date of the last change to the terms and the privacy policy, e.g. "2 janvier 2027". */
  updated: "29 décembre 2026",
};

export const isCompany = Boolean(PUBLISHER.siret);

export const isPublisherComplete = isCompany
  ? Object.values(PUBLISHER).every(Boolean)
  : Boolean(PUBLISHER.name && PUBLISHER.email && PUBLISHER.updated);
