/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import type { RecommendationResponse } from "@buywise/contracts";
import { AdvisorPanel } from "./AdvisorPanel";
import { AppProviders } from "../../app/providers";
const advisorMock = vi.hoisted(() => ({ ask: vi.fn(), cancel: vi.fn() }));
vi.mock("../../hooks/useAdvisor", () => ({ useAdvisor: () => ({ ask: advisorMock.ask, cancel: advisorMock.cancel, isPending: false, error: null }) }));
const response = fixture as RecommendationResponse;
describe("AdvisorPanel", () => {
  afterEach(() => { cleanup(); advisorMock.ask.mockReset(); advisorMock.cancel.mockReset(); });
  it("renders an accessible composer for a product context", () => { render(<AppProviders><AdvisorPanel response={response} selectedProducts={response.products.slice(0, 1)} comparison={null} onSearch={() => undefined} onCompare={() => undefined} /></AppProviders>); expect(screen.getByRole("heading", { name: "Ask about these recommendations" })).toBeTruthy(); expect(screen.getByRole("textbox", { name: "Ask about these recommendations" })).toBeTruthy(); expect(screen.getByRole("button", { name: "Which one is cheaper?" })).toBeTruthy(); });
  it("constructs a bounded frontend-shaped memory request without citation metadata", async () => {
    advisorMock.ask.mockResolvedValue({ reply: { answer: "General guidance.", referencedProductIds: [], nextAction: "none", suggestedQuery: null }, citations: [], warning: null, sessionId: null, generatedAt: "2026-08-03T00:00:00Z" });
    render(<AppProviders><AdvisorPanel response={response} selectedProducts={response.products.slice(0, 2)} comparison={null} onSearch={() => undefined} onCompare={() => undefined} /></AppProviders>);
    const input = screen.getByRole("textbox", { name: "Ask about these recommendations" }); fireEvent.change(input, { target: { value: "Is 16 GB memory enough for coding and college?" } }); fireEvent.submit(input.closest("form")!);
    await waitFor(() => expect(advisorMock.ask).toHaveBeenCalledTimes(1));
    const request = advisorMock.ask.mock.calls[0][0]; expect(request.originalQuery.toLowerCase()).toContain("laptop"); expect(request.products.length).toBeGreaterThan(0); expect(request.products.map((product: { id: string }) => product.id)).toEqual(response.products.slice(0, 5).map((product) => product.id)); expect(request.requirements).toBeTruthy(); expect(request.message).toBe("Is 16 GB memory enough for coding and college?"); expect(request.history).toEqual([]); expect(JSON.stringify(request)).not.toContain("citations");
  });
  it("sends every option on the page, with a selected near miss", async () => {
    advisorMock.ask.mockResolvedValue({ reply: null, citations: [], warning: null, sessionId: null, generatedAt: "2026-08-03T00:00:00Z" });
    const many = Array.from({ length: 7 }, (_, index) => ({ ...response.products[0]!, id: `p${index}`, canonicalKey: `p${index}` }));
    const near = { ...many[0]!, id: "near", canonicalKey: "near" };
    const explanation = { overview: "x", products: many.map((product) => ({ productId: product.id, summary: "s", strengths: [], tradeoffs: [] })) };
    render(<AppProviders><AdvisorPanel response={{ ...response, products: many, explanation }} selectedProducts={[many[6]!, near]} comparison={null} onSearch={() => undefined} onCompare={() => undefined} /></AppProviders>);
    fireEvent.click(screen.getByRole("button", { name: "Which one is cheaper?" }));
    await waitFor(() => expect(advisorMock.ask).toHaveBeenCalledTimes(1));
    expect(advisorMock.ask.mock.calls[0][0].products.map((product: { id: string }) => product.id)).toEqual(["p0", "p1", "p2", "p3", "p4", "p5", "p6", "near"]);
  });
  it("retains a returned session and sends it on the next request", async () => {
    advisorMock.ask.mockReset().mockResolvedValue({ reply: { answer: "Facts", referencedProductIds: [], nextAction: "none", suggestedQuery: null }, warning: null, sessionId: "11111111-1111-4111-8111-111111111111", generatedAt: "2026-08-03T00:00:00Z" });
    render(<AppProviders><AdvisorPanel response={response} selectedProducts={[]} comparison={null} onSearch={() => undefined} onCompare={() => undefined} /></AppProviders>);
    const input = screen.getByRole("textbox", { name: "Ask about these recommendations" }); fireEvent.change(input, { target: { value: "Which one is cheaper?" } }); fireEvent.submit(input.closest("form")!); await waitFor(() => expect(advisorMock.ask).toHaveBeenCalledTimes(1));
    fireEvent.change(input, { target: { value: "What information is missing?" } }); fireEvent.submit(input.closest("form")!); await waitFor(() => expect(advisorMock.ask).toHaveBeenCalledTimes(2)); expect(advisorMock.ask.mock.calls[1][0].sessionId).toBe("11111111-1111-4111-8111-111111111111"); expect(advisorMock.ask.mock.calls[1][0].resetSession).toBe(false);
  });
  it("clears the visible conversation without an automatic reset request", async () => {
    advisorMock.ask.mockReset().mockResolvedValue({ reply: { answer: "Facts", referencedProductIds: [], nextAction: "none", suggestedQuery: null }, warning: null, sessionId: "22222222-2222-4222-8222-222222222222", generatedAt: "2026-08-03T00:00:00Z" });
    render(<AppProviders><AdvisorPanel response={response} selectedProducts={[]} comparison={null} onSearch={() => undefined} onCompare={() => undefined} /></AppProviders>);
    const input = screen.getByRole("textbox", { name: "Ask about these recommendations" }); fireEvent.change(input, { target: { value: "Which one is cheaper?" } }); fireEvent.submit(input.closest("form")!); await waitFor(() => expect(screen.getByRole("button", { name: "Start new conversation" })).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Start new conversation" })); expect(screen.queryByText("Facts")).toBeNull(); expect(advisorMock.ask).toHaveBeenCalledTimes(1); fireEvent.change(input, { target: { value: "Which has the better rating?" } }); fireEvent.submit(input.closest("form")!); await waitFor(() => expect(advisorMock.ask).toHaveBeenCalledTimes(2)); expect(advisorMock.ask.mock.calls[1][0].sessionId).toBe("22222222-2222-4222-8222-222222222222"); expect(advisorMock.ask.mock.calls[1][0].resetSession).toBe(true);
  });
  it("renders citations beneath the associated assistant answer and excludes them from history", async () => {
    const citation = { citationId: "kch_aaaaaaaaaaaaaaaaaaaaaaaa", category: "laptop", documentId: "laptop-memory", documentVersion: "1.0.0", documentTitle: "Laptop memory guidance", sectionId: "memory", sectionHeading: "Capacity and workload fit", excerpt: "Memory capacity should be considered alongside workload and upgradeability.", source: { type: "buywise_internal" as const, label: "BUYWISE", url: null }, corpusId: "buywise", corpusVersion: "1.0.0" };
    advisorMock.ask.mockResolvedValueOnce({ reply: { answer: "General memory guidance.", referencedProductIds: [], nextAction: "none", suggestedQuery: null }, citations: [citation], warning: null, sessionId: null, generatedAt: "2026-08-03T00:00:00Z" }).mockResolvedValueOnce({ reply: { answer: "Second answer.", referencedProductIds: [], nextAction: "none", suggestedQuery: null }, citations: [], warning: null, sessionId: null, generatedAt: "2026-08-03T00:00:00Z" });
    render(<AppProviders><AdvisorPanel response={response} selectedProducts={[]} comparison={null} onSearch={() => undefined} onCompare={() => undefined} /></AppProviders>);
    const input = screen.getByRole("textbox", { name: "Ask about these recommendations" }); fireEvent.change(input, { target: { value: "Is 16 GB memory enough?" } }); fireEvent.submit(input.closest("form")!); await waitFor(() => expect(screen.getByText("Sources used (1)")).toBeTruthy()); expect(screen.getByRole("article", { name: "Assistant message" })).toBeTruthy(); expect(screen.getByText("Capacity and workload fit — Laptop memory guidance")).toBeTruthy(); expect(screen.getByText(citation.excerpt)).toBeTruthy(); expect(document.querySelector("details > summary")).toBeTruthy(); expect(screen.queryByText(citation.citationId)).toBeNull();
    fireEvent.change(input, { target: { value: "What information is missing?" } }); fireEvent.submit(input.closest("form")!); await waitFor(() => expect(advisorMock.ask).toHaveBeenCalledTimes(2)); expect(advisorMock.ask.mock.calls[1][0].history.every((item: { citations?: unknown }) => !("citations" in item))).toBe(true);
  });
});
