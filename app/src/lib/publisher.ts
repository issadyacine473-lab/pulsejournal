/**
 * Publisher details shown on the legal pages. Fill them in here only: while a value is
 * empty, the pages show a highlighted placeholder and a warning.
 */
export const PUBLISHER = {
  name: "",
  legalForm: "",
  address: "",
  siret: "",
  director: "",
  email: "",
  phone: "",
  /** Date of the last change to the terms and the privacy policy, e.g. "2 janvier 2027". */
  updated: "",
};

export const isPublisherComplete = Object.values(PUBLISHER).every(Boolean);
