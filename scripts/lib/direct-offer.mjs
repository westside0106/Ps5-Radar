const product =
  /^https:\/\/store\.playstation\.com\/de-de\/product\/([A-Z0-9_-]+)\/?$/;
export const productId = (url) => product.exec(url)?.[1];
const money = (n) => (n / 100).toFixed(2).replace(".", ",") + " €";
function titleKey(title) {
  return title
    .replace(/&amp;/gi, "&")
    .replace(/[™®]/g, "")
    .replace(/\s*(?:Version:\s*PS[45]|\(PS4 & PS5\))$/i, "")
    .trim()
    .toLowerCase();
}
export function directOffer(html, source, now) {
  const id = productId(source.url);
  const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
  if (
    !id ||
    !title ||
    !source.title ||
    titleKey(title) !== titleKey(source.title)
  )
    return null;
  const matches = new Map();
  for (const [, raw] of html.matchAll(
    /<script\b[^>]*\btype=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    if (!raw.includes(id)) continue;
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      continue;
    }
    if (data?.args?.productId !== id) continue;
    for (const [key, cta] of Object.entries(data.cache || {})) {
      const p = cta?.price;
      if (
        !key.startsWith("GameCTA:ADD_TO_CART:ADD_TO_CART:" + id + "-") ||
        cta.type !== "ADD_TO_CART" ||
        !p
      )
        continue;
      if (
        p.currencyCode !== "EUR" ||
        p.applicability !== "APPLICABLE" ||
        p.isExclusive !== false ||
        p.isTiedToSubscription !== false ||
        JSON.stringify(p.serviceBranding) !== '["NONE"]' ||
        !Array.isArray(p.qualifications) ||
        p.qualifications.length
      )
        continue;
      const end = Number(p.endTime),
        a = p.discountedValue,
        b = p.basePriceValue;
      if (
        !/^\d{13}$/.test(p.endTime) ||
        end <= now ||
        !Number.isSafeInteger(a) ||
        !Number.isSafeInteger(b) ||
        a <= 0 ||
        b <= a ||
        b > 99999
      )
        continue;
      const pct = Math.round((1 - a / b) * 100);
      if (pct < 10 || pct > 95) continue;
      const offer = {
        price: money(a),
        oldPrice: money(b),
        discount: "-" + pct + " %",
        end: new Date(end).toISOString(),
      };
      matches.set(JSON.stringify(offer), offer);
    }
  }
  return matches.size === 1 ? [...matches.values()][0] : null;
}
export async function readProduct(url) {
  if (!productId(url)) throw Error("Ungültige Produktquelle");
  const res = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: { "accept-language": "de-DE" },
  });
  if (!res.ok || productId(res.url) !== productId(url))
    throw Error("Produkt nicht erreichbar");
  return res.text();
}
