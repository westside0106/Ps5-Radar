import { storeIdentity, titleKey } from '../../lib/ps-plus-catalog.mjs';

// A news headline mentioning PS5 is not a game listing.
export function monthlyHeading(raw) {
  const match = raw.match(/^(.+?)\s*(?:\||–|-)\s*(PS[45](?:\s*[,/]\s*PS[45])?)\s*$/i);
  if (!match || !match[1].trim() || /letzte chance|playstation plus/i.test(match[1])) return null;
  return { title: match[1].trim(), platform: match[2].replace(/\s*[,/]\s*/g, ' · ') };
}

export function identifiedLineup(games, previous, catalog = []) {
  const ids = new Set(), titles = new Set(), result = [];
  for (const game of games) {
    const key = titleKey(game.title);
    const old = previous.find(row => titleKey(row.title) === key);
    const matches = catalog.filter(row => row.services?.includes('essential') &&
      titleKey(row.title) === key && row.id && row.id === storeIdentity(row.storeUrl));
    if (!game.storeUrl && matches.length > 1) return [];
    const storeUrl = game.storeUrl || matches[0]?.storeUrl || old?.storeUrl;
    const id = storeIdentity(storeUrl);
    if (!key || !id || ids.has(id) || titles.has(key)) return [];
    ids.add(id); titles.add(key);
    result.push({ ...game, storeUrl });
  }
  return result.length >= 3 ? result : [];
}
