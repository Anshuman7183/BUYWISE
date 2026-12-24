/**
 * Keeps a live search result only if its title is the kind of product that was
 * asked for. Title rules only: simple enough to explain, and not perfect.
 */
const SYNONYMS: Record<string, string[]> = {
  earbud: ["earbud", "ear bud", "tws"],
  headphone: ["headphone", "headset"],
  laptop: ["laptop"],
  phone: ["phone", "smartphone", "mobile"],
  smartphone: ["smartphone", "phone", "mobile"],
  backpack: ["backpack", "rucksack"],
  sunscreen: ["sunscreen", "sun screen", "sunblock"],
  powerbank: ["power bank"],
  mixergrinder: ["mixer grinder", "mixie"]
};

// A title is an accessory when one of these follows the product name ("laptop stand").
const ACCESSORIES = new Set(["case", "cover", "sleeve", "stand", "bag", "backpack", "skin", "protector", "charger", "cable", "adapter", "holder", "strap", "mount", "cushion", "replacement", "spare", "refill", "pouch", "guard", "tip", "jar", "lid", "blade", "table", "pad", "sticker", "cleaner", "cleaning"]);

const singular = (word: string): string => word.endsWith("sses") ? word.slice(0, -2) : word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
const words = (value: string): string[] => value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(singular);

/** Index of the last word of `term` in `title`, or -1. "powerbank" matches "power bank". */
function find(title: string[], term: string[]): number {
  const joined = term.join("");
  for (let start = 0; start < title.length; start += 1) {
    let window = "";
    for (let end = start; end < title.length && window.length < joined.length; end += 1) {
      window += title[end];
      if (window === joined) return end;
    }
  }
  return term.every((word) => title.includes(word)) ? Math.max(...term.map((word) => title.indexOf(word))) : -1;
}

/** "trimmer for men" must not return one sold for women, and the reverse. */
export function matchesAudience(title: string, constraints: string[]): boolean {
  const asked = words(constraints.join(" "));
  const found = words(title);
  const men = (list: string[]) => list.includes("men") || list.includes("man");
  const women = (list: string[]) => list.includes("women") || list.includes("woman") || list.includes("lady") || list.includes("ladie");
  if (men(asked) && !women(asked)) return men(found) || !women(found);
  if (women(asked) && !men(asked)) return women(found) || !men(found);
  return true;
}

/** Used goods are left out unless the person asked for them. */
export function isUsedGoods(title: string): boolean {
  return /\b(refurbished|renewed|pre-?owned|second[- ]?hand|used)\b/i.test(title);
}

export const wantsUsedGoods = (constraints: string[]): boolean => isUsedGoods(constraints.join(" "));

export function matchesProduct(title: string, productTerms: string[]): boolean {
  const all = words(title);
  const head = words(title.split(/\bwith\b|\bincluding\b|\||\(|,| - | – /i)[0] ?? title);
  const forIndex = all.findIndex((word) => word === "for" || word === "compatible");
  // "bag" next to "laptop bag" is too broad: drop a term that is only part of a longer one.
  const asked = productTerms.map(words).filter((term) => term.length > 0);
  const specific = asked.filter((term) => !asked.some((other) => other.length > term.length && term.every((word) => other.includes(word))));
  const terms = specific.flatMap((term) => SYNONYMS[term.join("")] ?? [term.join(" ")]).map(words);
  return terms.some((term) => {
    const position = find(all, term);
    if (position < 0) return false;
    if (forIndex >= 0 && position > forIndex) return false; // "case for earbuds"
    return !head.some((word, index) => index > position && ACCESSORIES.has(word) && !term.includes(word)
      && !/^\d+$/.test(head[index - 1] ?? "") && head[index - 1] !== "charging");
  });
}
