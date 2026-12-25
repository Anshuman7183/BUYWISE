import type { ReactNode } from "react";

/** Simple line drawings, one per category, on a 64 by 64 grid. The first pattern that matches wins. */
const DRAWINGS: Array<[string, RegExp, ReactNode]> = [
  ["backpack", /backpack|\bbag\b/i, <><path d="M24 14a8 8 0 0 1 16 0" /><path d="M14 30a16 16 0 0 1 36 0v20a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" /><path d="M22 38h20v16H22zM22 44h20M26 24h12" /></>],
  ["laptop", /laptop|notebook/i, <><rect x="13" y="14" width="38" height="26" rx="3" /><path d="M6 46h52l-3 5H9zM27 46h10" /></>],
  ["monitor", /monitor/i, <><rect x="7" y="11" width="50" height="32" rx="3" /><path d="M32 43v10M21 53h22" /></>],
  ["keyboard", /keyboard/i, <><rect x="5" y="19" width="54" height="27" rx="4" /><path d="M13 28h2M21 28h2M29 28h2M37 28h2M45 28h6M13 37h4M23 37h18M47 37h4" /></>],
  ["headphones", /headphone|headset/i, <><path d="M12 38v-4a20 20 0 0 1 40 0v4" /><rect x="8" y="36" width="11" height="17" rx="5" /><rect x="45" y="36" width="11" height="17" rx="5" /></>],
  ["earbuds", /earbud|earphone|\btws\b/i, <><path d="M24 14a8 8 0 1 0-6 14v18a4 4 0 0 0 7 0V22" /><path d="M40 14a8 8 0 1 1 6 14v18a4 4 0 0 1-7 0V22" /></>],
  ["watch", /watch/i, <><circle cx="32" cy="32" r="14" /><path d="M24 20l2-12h12l2 12M24 44l2 12h12l2-12M32 24v8l5 4" /></>],
  ["phone", /phone|mobile/i, <><rect x="19" y="7" width="26" height="50" rx="5" /><path d="M29 50h6M28 13h8" /></>],
  ["mixer", /mixer|grinder|blender/i, <><path d="M20 9h26l-4 27H24zM46 15h7v13h-9" /><path d="M23 36h20l5 19H18z" /><circle cx="33" cy="46" r="4" /></>],
  ["kettle", /kettle/i, <><path d="M20 20h22l6 34H15zM24 20a7 7 0 0 1 14 0M42 24c14-4 16 14 5 20M19 27l-9-4 6 18" /><path d="M12 58h40" /></>],
  ["cooker", /cooker/i, <><path d="M11 27h38v20a7 7 0 0 1-7 7H18a7 7 0 0 1-7-7zM8 27h52M15 27c1-9 29-9 30 0M30 20v-7M26 13h8" /><path d="M49 33h10" /></>],
  ["washing machine", /wash/i, <><rect x="12" y="7" width="40" height="50" rx="4" /><path d="M12 18h40M19 13h6M44 13h1" /><circle cx="32" cy="37" r="12" /><path d="M23 38c5-4 8 4 18-1" /></>],
  ["fridge", /fridge|refrigerator/i, <><rect x="16" y="6" width="32" height="50" rx="4" /><path d="M16 25h32M23 13v6M23 32v10M21 56v3M43 56v3" /></>],
  ["air conditioner", /air conditioner|\bac\b/i, <><rect x="6" y="13" width="52" height="21" rx="4" /><path d="M13 27h38M46 20h5M20 41c4 4-4 6 0 11M32 41c4 4-4 6 0 11M44 41c4 4-4 6 0 11" /></>],
  ["shoe", /shoe|sneaker/i, <><path d="M7 25c6 6 13 5 17-5l13 15 15 4c5 2 6 5 5 10H7z" /><path d="M7 43h50M28 26l-5 4M33 31l-5 4" /></>],
  ["chair", /chair/i, <><path d="M21 8h22l-2 25H23zM17 33h30v6H17zM32 39v11M18 57l14-7 14 7" /><path d="M13 23v14M51 23v14" /></>]
];
const BOX = <><path d="M32 8l22 11v26L32 56 10 45V19z" /><path d="M10 19l22 11 22-11M32 30v26M21 13l22 11" /></>;

export function CategoryIcon({ text, size = 48 }: { text: string; size?: number }) {
  const drawing = DRAWINGS.find(([, pattern]) => pattern.test(text));
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-drawing={drawing?.[0] ?? "box"}>{drawing?.[2] ?? BOX}</svg>;
}
