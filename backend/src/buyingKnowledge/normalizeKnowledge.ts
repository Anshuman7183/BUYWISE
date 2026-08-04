const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export function containsControlCharacters(value: string): boolean { return CONTROL.test(value); }
export function normalizeKnowledgeText(value: string): string {
  return value.replace(/\r\n?/g, "\n").split(/\n\s*\n/).map((paragraph) => paragraph.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n\n");
}
export function normalizeKnowledgeTerm(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
export function normalizeKnowledgeTag(value: string): string { return normalizeKnowledgeTerm(value).replace(/\s+/g, "-"); }
export function knowledgeTokens(value: string): string[] { return normalizeKnowledgeTerm(value).split(" ").filter((term) => term.length > 1 && !/^\d+$/.test(term)); }
