export const intlLocale = (locale: string) => (locale === "en" ? "en-GB" : "fr-FR");

/** "+2 480 €", "-120,50 €": decimals only when the amount has some. */
export function signedMoney(value: number, currency: string, locale: string): string {
  const rounded = Math.round(value * 100) / 100;
  const digits = Number.isInteger(rounded) ? 0 : 2;
  try {
    return new Intl.NumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      signDisplay: "exceptZero",
    }).format(rounded);
  } catch {
    return `${rounded > 0 ? "+" : ""}${rounded.toFixed(digits)} ${currency}`;
  }
}

export function plainNumber(value: number, locale: string, digits = 2): string {
  return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: digits }).format(value);
}

export function closedLabel(iso: string, locale: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const day = d.toLocaleDateString(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = d.toLocaleTimeString(intlLocale(locale), { hour: "2-digit", minute: "2-digit" });
  return `${day} · ${time}`;
}

export const sign = (value: number) => (value > 0 ? "gain" : value < 0 ? "loss" : "");
