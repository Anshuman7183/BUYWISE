// Reads rupee amounts for the backup reader. When unsure, it returns no budget.
const CURRENCY = "(?:₹|\\brs\\.?|\\binr)?\\s*";
const SCALE = "(?:\\s*(lakhs?|lacs?|crores?|hazaa?r|thousand|k)(?![a-z]))?";
// A number followed by one of these measures something else.
const MEASURE = "(?!\\s*-?\\s*(?:gb|tb|hz|mah|mp|w\\b|watts?|inch|cm\\b|kg|ml\\b|litres?|liters?|ltr|star|hours?|hrs?\\b|years?|seater|days?|%|\"))";
const NUMBER = `${CURRENCY}(?<![a-z0-9.,])(\\d+(?:,\\d+)*(?:\\.\\d+)?)${SCALE}(?![a-z0-9]|[.,]\\d)${MEASURE}`;

const MULTIPLIER: Array<[RegExp, number]> = [[/^(lakh|lac)/, 100_000], [/^crore/, 10_000_000], [/^(k$|haz|thousand)/, 1000]];
const scaleOf = (unit: string | undefined): number => MULTIPLIER.find(([pattern]) => unit && pattern.test(unit))?.[1] ?? 1;
const value = (digits: string, unit: string | undefined): number => Math.round(Number(digits.replace(/,/g, "")) * scaleOf(unit));

const range = new RegExp(`(\\b(?:between|from)\\s+)?${NUMBER}\\s*(\\band\\b|\\bto\\b|\\bse\\b|-|–)\\s*${NUMBER}(?:\\s*(?:tak|ke beech)\\b)?`, "i");
const maximum = [
  new RegExp(`\\b(?:(?:no|not) more than|under|below|upto|up to|within|less than|max(?:imum)?|budget(?: of| is| hai)?)\\s*[:=-]?\\s*${NUMBER}`, "i"),
  new RegExp(`${NUMBER}\\s*(?:rupees?|rupaye|rs)?\\s*(?:tak|ke andar|ke ander|ke under|se kam|se niche|se neeche|or less|max|budget)\\b`, "i")
];
const minimum = [
  new RegExp(`\\b(?:above|over|at least|more than|min(?:imum)?)\\s*[:=-]?\\s*${NUMBER}`, "i"),
  new RegExp(`${NUMBER}\\s*(?:rupees?|rupaye|rs)?\\s*(?:se (?:zyada|jyada|upar)|or more)\\b`, "i")
];
// An amount on its own, at the end of the request: "laptop 50000", "kettle 2k".
const bare = new RegExp(`${NUMBER}\\s*(?:rupees?|rupaye|rs|/-)?[\\s?.!]*$`, "i");
const modelName = /\b(rtx|gtx|rx|ryzen|i[3579]|note|galaxy|iphone|pixel|model|series)\s*-?$/i;

export interface Amounts { min: number | null; max: number | null; rest: string }

/** The budget in a request, and the request with the budget words taken out. */
export function readAmounts(query: string): Amounts {
  let rest = query;
  const take = (found: RegExpExecArray) => { rest = `${rest.slice(0, found.index)} ${rest.slice(found.index + found[0].length)}`; };

  const both = range.exec(rest);
  if (both) {
    const [, prefix, first, firstUnit, joiner, second, secondUnit] = both;
    const max = value(second!, secondUnit);
    let min = value(first!, firstUnit);
    // "40 to 60k": the unit belongs to both numbers.
    if (!firstUnit && secondUnit && min * scaleOf(secondUnit) <= max) min *= scaleOf(secondUnit);
    const isMoney = prefix || firstUnit || secondUnit || (min >= 500 && max >= 500);
    if (isMoney && (joiner!.toLowerCase() !== "and" || prefix) && min <= max) { take(both); return { min, max, rest }; }
  }

  const first = (patterns: RegExp[]): number | null => {
    for (const pattern of patterns) {
      const found = pattern.exec(rest);
      if (found) { take(found); return value(found[1]!, found[2]); }
    }
    return null;
  };
  let max = first(maximum.slice(0, 1));
  let min = first(minimum);
  max ??= first(maximum.slice(1));
  if (min !== null && max !== null && min > max) min = null;

  if (min === null && max === null) {
    const found = bare.exec(rest);
    if (found) {
      const [, digits, unit] = found;
      const amount = value(digits!, unit);
      const before = rest.slice(0, found.index);
      const looksLikeSomethingElse = modelName.test(before) || /^[48]k$/i.test(`${digits}${unit ?? ""}`) || (!unit && /^20[0-3]\d$/.test(digits!));
      if (amount >= 500 && before.trim() && !looksLikeSomethingElse) { take(found); max = amount; }
    }
  }
  return { min, max, rest };
}
