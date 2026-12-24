/**
 * Flags laptop listings worth asking the seller about. It does not say they are used:
 * old hardware and very low prices are only reasons to check.
 */
export const CONDITION_NOTE = "Check condition with seller";
export const LOW_LAPTOP_PRICE = 15000;

const OLD_HARDWARE = [
  /\b([1-9]|10)\s*(st|nd|rd|th)\b(?!\s*anniversary)/i, // "6th Gen", "i7 8th": 10th generation or older
  /\bi[3579][-\s]?([2-9]\d{3}|10\d{2,3})[a-z]{0,2}\d?\b/i, // model numbers such as i5-7200U or i5-1035G1
  /\bcore\s*2\s*(duo|quad)\b/i,
  /\bddr3\b/i
];

export const needsConditionCheck = (title: string, price: number | null): boolean =>
  (price !== null && price < LOW_LAPTOP_PRICE) || OLD_HARDWARE.some((pattern) => pattern.test(title));
