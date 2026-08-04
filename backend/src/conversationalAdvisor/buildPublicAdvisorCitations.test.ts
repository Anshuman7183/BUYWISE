import { describe, expect, it } from "vitest";
import { AdvisorCitationSchema } from "@buywise/contracts";
import { buildAdvisorCitationExcerpt, buildPublicAdvisorCitations } from "./buildPublicAdvisorCitations";
import type { AdvisorKnowledgeEvidence } from "./advisorKnowledgeTypes";

const evidence = (id: string, content: string): AdvisorKnowledgeEvidence => ({ citationId: id, chunkId: id, corpusId: "buywise", corpusVersion: "1", documentId: "doc", documentVersion: "1", category: "laptop", title: "Laptop guidance", sectionId: id, heading: "Guidance", content, source: { type: "buywise_internal", label: "BUYWISE", url: null } });
describe("public advisor citations", () => {
  it("maps only referenced evidence in evidence order and bounds the excerpt", () => {
    const items = [evidence("kch_aaaaaaaaaaaaaaaaaaaaaaaa", "Battery capacity should be considered alongside observed runtime."), evidence("kch_bbbbbbbbbbbbbbbbbbbbbbbb", "Unreferenced guidance.")];
    const citations = buildPublicAdvisorCitations(items, [items[0]!.citationId, items[0]!.citationId]);
    expect(citations).toHaveLength(1); expect(citations[0]!.citationId).toBe(items[0]!.citationId); expect(AdvisorCitationSchema.parse(citations[0])).toEqual(citations[0]);
  });
  it("normalizes whitespace and truncates long content once", () => {
    const text = `${"A complete sentence. ".repeat(30)}tail`;
    const value = buildAdvisorCitationExcerpt(text);
    expect(value.length).toBeLessThanOrEqual(301); expect(value.endsWith("…")).toBe(true); expect(value).not.toContain("  ");
  });
  it("returns no citations for empty or unknown references", () => {
    expect(buildPublicAdvisorCitations([evidence("kch_aaaaaaaaaaaaaaaaaaaaaaaa", "Text")], [])).toEqual([]);
    expect(buildPublicAdvisorCitations([evidence("kch_aaaaaaaaaaaaaaaaaaaaaaaa", "Text")], ["kch_bbbbbbbbbbbbbbbbbbbbbbbb"])).toEqual([]);
  });
});
