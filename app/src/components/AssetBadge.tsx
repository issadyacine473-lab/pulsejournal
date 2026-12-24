import sprite from "../assets/logos.svg?url";
import { assetLogo } from "../lib/assetLogo";

/** Black brand logo on a white disc, or the first letter when there is no logo. */
export function AssetBadge({ symbol }: { symbol: string }) {
  const logo = assetLogo(symbol);
  return (
    <span className="asset" aria-hidden="true">
      {logo ? (
        <svg width="16" height="16" fill="currentColor">
          <use href={`${sprite}#${logo}`} />
        </svg>
      ) : (
        symbol.charAt(0).toUpperCase()
      )}
    </span>
  );
}
