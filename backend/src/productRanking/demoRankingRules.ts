/**
 * How the demo catalogue is compared, as data. For each category: which spec answers
 * which words, which direction is better, and which requirements are hard limits.
 */
export interface SpecRule {
  key: string;
  /** Words in a request that make this spec a priority. */
  asked: RegExp;
  lowerIsBetter?: boolean;
  /** Worst to best, for specs that are not numbers. Matches the whole value, or its ending. */
  tiers?: string[];
  /** How a value reads in a reason: "{}" is the spec value. */
  say: string;
}

export interface LimitRule {
  /** Finds the requirement in the request. */
  pattern: RegExp;
  key: string;
  /** "equal" (1.5 ton), "atLeast" (16 GB) or "match" (the spec must match `value`). */
  test: "equal" | "atLeast" | "match";
  value?: RegExp;
  /** What is missing: "{}" is the number asked for. */
  missing: string;
}

const NUMBER = "(\\d+(?:\\.\\d+)?)";
const number = (unit: string): RegExp => new RegExp(`(?<![\\d.])${NUMBER}\\s*-?\\s*(?:${unit})(?![a-z])`, "i");
const word = (pattern: RegExp, key: string, value: RegExp, missing: string): LimitRule => ({ pattern, key, test: "match", value, missing });

const family = /family|capacity|large|big|bada/i;
const durable = /durab|long lasting|warranty|reliab|sturdy/i;

export const DEMO_RULES: Record<string, { specs: SpecRule[]; limits: LimitRule[] }> = {
  laptop: {
    specs: [
      { key: "RAM", asked: /ram|memory|cod|program|multitask|editing|performance|fast|office/i, say: "{} RAM" },
      { key: "Battery life", asked: /battery|backup|college|travel/i, say: "{} of battery life" },
      { key: "Storage", asked: /storage|editing|cod|program|space/i, say: "{} storage" },
      { key: "Weight", asked: /portab|light ?weight|light\b|travel|carry|college/i, lowerIsBetter: true, say: "{} weight" },
      { key: "Graphics", asked: /gam|graphic|editing|design|render/i, tiers: ["Integrated", "Dedicated 4 GB", "Dedicated 6 GB", "Dedicated 8 GB"], say: "{} graphics" },
      { key: "Display", asked: /display|screen|sharp/i, tiers: ["1080p", "touch", "144 Hz", "240 Hz", "2K", "3K"], say: "{} display" }
    ],
    limits: [
      { pattern: /(\d+)\s*gb\s*(?:of\s*)?ram|(\d+)\s*gb(?!\s*(?:ssd|storage|ram))/i, key: "RAM", test: "atLeast", missing: "less than {} GB RAM" },
      { pattern: /(\d+)\s*tb/i, key: "Storage", test: "atLeast", missing: "less than {} TB storage" },
      { pattern: number("inch(?:es)?"), key: "Display", test: "equal", missing: "not {} inch" },
      { pattern: number("hours?|hrs?"), key: "Battery life", test: "atLeast", missing: "under {} hours of battery" },
      word(/dedicated (?:graphics|gpu)/i, "Graphics", /dedicated/i, "no dedicated graphics")
    ]
  },
  phone: {
    specs: [
      { key: "Camera", asked: /camera|photo|selfie/i, say: "{} camera" },
      { key: "Battery", asked: /battery|backup/i, say: "{} battery" },
      { key: "RAM", asked: /ram\b|gam|performance|multitask|fast/i, say: "{} RAM" },
      { key: "Storage", asked: /storage|space/i, say: "{} storage" }
    ],
    limits: [
      { pattern: /(\d+)\s*gb\s*ram/i, key: "RAM", test: "atLeast", missing: "less than {} GB RAM" },
      { pattern: /(\d+)\s*gb\s*(?:storage|rom)/i, key: "Storage", test: "atLeast", missing: "less than {} GB storage" },
      { pattern: number("mp"), key: "Camera", test: "atLeast", missing: "camera below {} MP" },
      { pattern: number("mah"), key: "Battery", test: "atLeast", missing: "battery below {} mAh" }
    ]
  },
  audio: {
    specs: [
      { key: "Battery life", asked: /battery|backup|playtime/i, say: "{} of battery life" },
      { key: "Noise cancellation", asked: /noise|anc\b/i, tiers: ["No", "Calls only", "Yes"], say: "noise cancellation: {}" }
    ],
    limits: [
      word(/noise.?cancel|\banc\b/i, "Noise cancellation", /^yes$/i, "no noise cancellation"),
      word(/\bwireless\b|bluetooth/i, "Connection", /wireless/i, "not wireless"),
      word(/\bwired\b/i, "Connection", /wired/i, "not wired")
    ]
  },
  monitor: {
    specs: [
      { key: "Refresh rate", asked: /gam|refresh|smooth/i, say: "{} refresh rate" },
      { key: "Resolution", asked: /sharp|resolution|editing|design|cod|program|content|photo/i, tiers: ["1080p", "1440p", "3440x1440", "4K"], say: "{} resolution" },
      { key: "Size", asked: /big|large|screen space|movie/i, say: "{} screen" }
    ],
    limits: [
      { pattern: number("inch(?:es)?"), key: "Size", test: "equal", missing: "not {} inch" },
      { pattern: number("hz"), key: "Refresh rate", test: "atLeast", missing: "below {} Hz" },
      word(/\b4k\b/i, "Resolution", /4k/i, "not 4K"),
      word(/\b(?:1440p|2k|qhd)\b/i, "Resolution", /1440|4k/i, "below 1440p")
    ]
  },
  keyboard: {
    specs: [{ key: "Type", asked: /gam|typing|feel|durab/i, tiers: ["Membrane", "Scissor", "Scissor split", "Mechanical", "Mechanical hot-swap"], say: "{} keys" }],
    limits: [
      word(/mechanical/i, "Type", /mechanical/i, "not mechanical"),
      word(/\bwireless\b|bluetooth/i, "Connection", /wireless/i, "not wireless"),
      word(/\bwired\b/i, "Connection", /wired/i, "not wired")
    ]
  },
  mixer: {
    specs: [
      { key: "Power", asked: /power|grind|heavy|performance|fast/i, say: "{} motor" },
      { key: "Jars", asked: /jars?\b|family|variety/i, say: "{} jars" },
      { key: "Warranty", asked: durable, say: "{} warranty" }
    ],
    limits: [
      { pattern: number("w|watts?"), key: "Power", test: "atLeast", missing: "below {} W" },
      { pattern: number("jars?"), key: "Jars", test: "atLeast", missing: "fewer than {} jars" }
    ]
  },
  kettle: {
    specs: [
      { key: "Capacity", asked: family, say: "{} capacity" },
      { key: "Power", asked: /fast|quick|power|boil/i, say: "{} power" },
      { key: "Body", asked: /safe|cool.?touch|durab/i, tiers: ["Plastic", "Steel", "Glass", "Double wall"], say: "{} body" }
    ],
    limits: [
      { pattern: number("l|litres?|liters?"), key: "Capacity", test: "equal", missing: "not {} litre" },
      word(/\bsteel\b/i, "Body", /steel/i, "not a steel body"),
      word(/\bglass\b/i, "Body", /glass/i, "not a glass body")
    ]
  },
  cooker: {
    specs: [
      { key: "Capacity", asked: family, say: "{} capacity" },
      { key: "Material", asked: durable, tiers: ["Aluminium", "Hard anodised", "Stainless steel", "Triply steel"], say: "{} body" }
    ],
    limits: [
      { pattern: number("l|litres?|liters?"), key: "Capacity", test: "equal", missing: "not {} litre" },
      word(/induction/i, "Induction safe", /^yes$/i, "not induction safe"),
      word(/\bsteel\b/i, "Material", /steel/i, "not steel")
    ]
  },
  washer: {
    specs: [
      { key: "Capacity", asked: family, say: "{} capacity" },
      { key: "Spin speed", asked: /dry|spin|monsoon|fast/i, say: "{} spin" }
    ],
    limits: [
      word(/front.?load/i, "Type", /front load/i, "not front load"),
      word(/top.?load/i, "Type", /top load/i, "not top load"),
      word(/semi.?automatic/i, "Type", /semi/i, "not semi-automatic"),
      word(/fully.?automatic/i, "Type", /load/i, "not fully automatic"),
      { pattern: number("kg"), key: "Capacity", test: "equal", missing: "not {} kg" }
    ]
  },
  fridge: {
    specs: [
      { key: "Capacity", asked: family, say: "{} capacity" },
      { key: "Energy rating", asked: /electric|power|running cost|energy|saving|\bbill/i, say: "{} energy rating" }
    ],
    limits: [
      { pattern: number("l|litres?|liters?"), key: "Capacity", test: "atLeast", missing: "below {} litres" },
      { pattern: number("star"), key: "Energy rating", test: "atLeast", missing: "below {} star" },
      word(/single.?door/i, "Doors", /single/i, "not single door"),
      word(/double.?door/i, "Doors", /double/i, "not double door"),
      word(/side.?by.?side/i, "Doors", /side by side/i, "not side by side")
    ]
  },
  ac: {
    specs: [
      { key: "Energy rating", asked: /electric|power|running cost|energy|saving|\bbill/i, say: "{} energy rating" },
      { key: "Capacity", asked: /large room|big room|hall/i, say: "{} capacity" }
    ],
    limits: [
      { pattern: number("ton"), key: "Capacity", test: "equal", missing: "not {} ton" },
      { pattern: number("star"), key: "Energy rating", test: "atLeast", missing: "below {} star" },
      word(/\bsplit\b/i, "Type", /split/i, "not a split AC"),
      word(/\bwindow\b/i, "Type", /window/i, "not a window AC"),
      word(/inverter/i, "Type", /inverter/i, "not an inverter AC")
    ]
  },
  shoes: {
    specs: [
      { key: "Weight", asked: /light|speed|racing|fast/i, lowerIsBetter: true, say: "{} weight" },
      { key: "Cushioning", asked: /cushion|comfort|long run|knee|soft/i, tiers: ["Basic", "Medium", "Responsive", "High"], say: "{} cushioning" }
    ],
    limits: []
  },
  backpack: {
    specs: [
      { key: "Capacity", asked: /travel|trek|capacity|large|big|space/i, say: "{} capacity" },
      { key: "Water resistant", asked: /water|rain|monsoon/i, tiers: ["No", "Rain cover", "Yes"], say: "water resistance: {}" },
      { key: "Laptop sleeve", asked: /laptop|office/i, say: "{} laptop sleeve" }
    ],
    limits: [
      word(/water.?(?:proof|resistant)/i, "Water resistant", /yes|cover/i, "not water resistant"),
      { pattern: number("l|litres?|liters?"), key: "Capacity", test: "atLeast", missing: "below {} litres" },
      { pattern: number("inch(?:es)?"), key: "Laptop sleeve", test: "atLeast", missing: "no {} inch laptop sleeve" }
    ]
  },
  watch: {
    specs: [{ key: "Water resistance", asked: /water|swim|rain/i, tiers: ["30 m", "IP67", "IP68", "50 m", "100 m"], say: "{} water resistance" }],
    limits: [
      word(/leather/i, "Strap", /leather/i, "not a leather strap"),
      word(/\bsteel\b/i, "Strap", /steel/i, "not a steel strap"),
      word(/silicone/i, "Strap", /silicone/i, "not a silicone strap")
    ]
  },
  chair: {
    specs: [
      { key: "Back support", asked: /back|lumbar|posture|long hours|comfort/i, tiers: ["Basic", "Padded", "Mesh", "Lumbar", "Lumbar and headrest", "Adjustable lumbar", "Dynamic lumbar"], say: "back support: {}" },
      { key: "Armrests", asked: /arm/i, tiers: ["Fixed", "Padded", "Adjustable", "3D adjustable", "4D adjustable"], say: "{} armrests" },
      { key: "Recline", asked: /reclin|relax/i, tiers: ["No", "Tilt", "120 degrees", "135 degrees", "150 degrees"], say: "recline: {}" }
    ],
    limits: [
      word(/headrest/i, "Back support", /headrest/i, "no headrest listed"),
      word(/lumbar/i, "Back support", /lumbar/i, "no lumbar support"),
      word(/adjustable arm/i, "Armrests", /adjustable/i, "armrests not adjustable"),
      word(/\bmesh\b/i, "Back support", /mesh/i, "no mesh back listed")
    ]
  }
};

export const CHEAPNESS_ASKED = /cheap|value|sasta|afford|lowest price|paisa vasool/i;
export const REAL_BRANDS = /\b(apple|iphone|macbook|samsung|oneplus|xiaomi|redmi|realme|oppo|vivo|sony|lg|boat|jbl|dell|hp|lenovo|asus|acer|prestige|hawkins|philips|bajaj|havells|whirlpool|godrej|voltas|daikin|nike|adidas|puma|skybags|american tourister|wildcraft|titan|casio|fastrack|logitech|benq|panasonic|pigeon|butterfly|preethi)\b/gi;
/** Things no sample records, so they can only be named, not checked. */
export const UNCHECKABLE = /\b(women(?:['’]s)?|men(?:['’]s)?|ladies|kids?|boys?|girls?|red|blue|black|white|green|pink|grey|gray|yellow|brown|purple|silver|colou?r)\b/gi;
