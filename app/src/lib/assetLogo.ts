/** Ticker → symbol id in assets/logos.svg. */
const STOCKS: Record<string, string> = {
  NVDA: "nvidia",
  AAPL: "apple",
  META: "meta",
  AMZN: "amazon",
  TSLA: "tesla",
  MSFT: "microsoft",
  GOOGL: "google",
  GOOG: "google",
  NFLX: "netflix",
  AMD: "amd",
  ADBE: "adobe",
  PYPL: "paypal",
  V: "visa",
  MA: "mastercard",
  SPOT: "spotify",
  UBER: "uber",
  ABNB: "airbnb",
  SHOP: "shopify",
  CRM: "salesforce",
  ORCL: "oracle",
  IBM: "ibm",
  INTC: "intel",
  CSCO: "cisco",
  QCOM: "qualcomm",
  AVGO: "broadcom",
  NKE: "nike",
  SBUX: "starbucks",
  MCD: "mcdonalds",
  PEP: "pepsi",
  TGT: "target",
  BA: "boeing",
  GM: "generalmotors",
  TM: "toyota",
  PLTR: "palantir",
  SNOW: "snowflake",
  NET: "cloudflare",
  ZM: "zoom",
  BABA: "alibabadotcom",
  HOOD: "robinhood",
  RBLX: "roblox",
  SNAP: "snapchat",
  PINS: "pinterest",
  RDDT: "reddit",
  JPM: "chase",
  BAC: "bankofamerica",
  HPQ: "hp",
  DELL: "dell",
  ACN: "accenture",
  RNO: "renault",
  VOW3: "volkswagen",
  BMW: "bmw",
  MBG: "mercedes",
  CA: "carrefour",
  ORA: "orange",
  UBI: "ubisoft",
  SAP: "sap",
  U: "unity",
  EA: "ea",
  XYZ: "square",
  DDOG: "datadog",
  MDB: "mongodb",
  GTLB: "gitlab",
  TEAM: "atlassian",
};

const CRYPTO: Record<string, string> = {
  BTC: "bitcoin",
  XBT: "bitcoin",
  ETH: "ethereum",
  SOL: "solana",
  ADA: "cardano",
  XRP: "xrp",
  DOGE: "dogecoin",
  LTC: "litecoin",
  DOT: "polkadot",
  LINK: "chainlink",
  BNB: "binance",
  POL: "polygon",
  MATIC: "polygon",
  USDT: "tether",
  XLM: "stellar",
  XMR: "monero",
  BCH: "bitcoincash",
};

const has = (map: Record<string, string>, key: string) => Object.prototype.hasOwnProperty.call(map, key);

/** Accepts "AAPL", "NASDAQ:AAPL", "AAPL.US", "BTCUSDT", "BTC/USD", "ETH-PERP"… */
export function assetLogo(symbol: string): string | null {
  const ticker = symbol.trim().toUpperCase().split(":").pop() ?? "";
  if (has(STOCKS, ticker)) return STOCKS[ticker];
  const stock = ticker.replace(/\.(US|O|N|OQ|PA|DE|F)$/, "");
  if (has(STOCKS, stock)) return STOCKS[stock];
  const coin = ticker
    .replace(/[^A-Z0-9]/g, "")
    .replace(/PERP$/, "")
    .replace(/(?<=..)(USDT|USDC|BUSD|USD|EUR|GBP|BTC)$/, "");
  return has(CRYPTO, coin) ? CRYPTO[coin] : null;
}
