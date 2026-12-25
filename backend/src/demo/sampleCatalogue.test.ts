import { describe, expect, it } from "vitest";
import { demoExamples, findSamples, sampleCatalogue, SampleCatalogueSchema } from "./sampleCatalogue";
import { MockLLMProvider } from "../llm/providers/mockProvider";
import { MockProductSource } from "../productSources/sources/mockProductSource";
import { ProductPipelineService } from "../productPipeline/productPipelineService";
import { ProductSourceOrchestrator } from "../productSources";

const pipeline = new ProductPipelineService({ orchestrator: new ProductSourceOrchestrator([new MockProductSource()]) });
const run = async (query: string) => pipeline.process({ query, requirements: await new MockLLMProvider().parseRequirements(query) });

describe("sample catalogue", () => {
  const products = sampleCatalogue.categories.flatMap((category) => category.products);
  it("passes its schema with 15 categories and about 150 products", () => {
    expect(SampleCatalogueSchema.safeParse(sampleCatalogue).success).toBe(true);
    expect(sampleCatalogue.categories).toHaveLength(15);
    expect(products).toHaveLength(150);
    expect(new Set(products.map((product) => product.id)).size).toBe(150);
    expect(new Set(products.map((product) => product.title)).size).toBe(150);
  });
  it("names no real shop, and has no links or ratings", () => {
    expect(JSON.stringify(sampleCatalogue)).not.toMatch(/amazon|flipkart|croma|myntra|meesho|reliance|snapdeal|ajio|https?:|"rating"|reviewCount/i);
  });
  it.each(demoExamples)("shows results for the example %s", async (query) => {
    const result = await run(query);
    expect(result.records.length).toBeGreaterThan(0);
    expect(result.records.every((record) => record.product.merchant === "Sample store" && record.product.rating === null)).toBe(true);
    expect(Object.keys(result.records[0]!.product.specifications).length).toBeGreaterThan(0);
  });
  it.each([["water bottle"], ["gold ring"], ["laptop bag"], ["clothes iron"], ["phone stand"]])("does not cover %s", (term) => {
    expect(findSamples([term], null)).toEqual([]);
  });
  it("says so for a request outside the catalogue", async () => {
    const result = await run("water bottle under 500");
    expect(result.records).toEqual([]);
    expect(result.warnings.join(" ")).toContain("The demo doesn't cover this product yet");
  });
  it("keeps earbuds and headphones apart", () => {
    expect(findSamples(["wireless earbuds"], null).every((product) => product.kind === "earbud")).toBe(true);
    expect(findSamples(["headphones"], null).every((product) => product.kind === "headphone")).toBe(true);
  });
});
