import { useRef, useState } from "react";
import type { AdvisorResponse, ComparisonResponse, Product, RecommendationResponse } from "@buywise/contracts";
import { ADVISOR_MAX_PRODUCTS, AdvisorRequestSchema } from "@buywise/contracts";
import { useAdvisor } from "../../hooks/useAdvisor";
import { AdvisorAction } from "./AdvisorAction";
import { AdvisorComposer } from "./AdvisorComposer";
import { AdvisorMessageList } from "./AdvisorMessageList";
import type { AdvisorDisplayMessage } from "./types";

type AdvisorPanelProps = {
  response: RecommendationResponse;
  selectedProducts: Product[];
  comparison: ComparisonResponse | null;
  onSearch: (query: string) => void;
  onCompare: () => void;
};

const starterQuestions = ["Which one is cheaper?", "Which has the better rating?", "What information is missing?", "Why is the first product recommended?"];

export function AdvisorPanel({ response, selectedProducts, comparison, onSearch, onCompare }: AdvisorPanelProps) {
  const [messages, setMessages] = useState<AdvisorDisplayMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [advisorResponse, setAdvisorResponse] = useState<AdvisorResponse | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [resetSessionOnNextRequest, setResetSessionOnNextRequest] = useState(false);
  const advisor = useAdvisor();
  const localSequence = useRef(0);
  const localId = useRef(0);

  const resetAdvisor = () => {
    advisor.cancel();
    localSequence.current += 1;
    setMessages([]);
    setDraft("");
    setAdvisorResponse(null);
    setResetSessionOnNextRequest(true);
  };

  const submit = async (message = draft) => {
    const trimmed = message.trim();
    if (!trimmed || advisor.isPending) return;
    const resetForRequest = resetSessionOnNextRequest;
    const token = ++localSequence.current;
    // Everything on the page, so "which is cheapest" can't miss one. A selected near miss isn't in the ranked list.
    const products = [...new Map([...response.products.slice(0, ADVISOR_MAX_PRODUCTS - 4), ...selectedProducts].map((product) => [product.id, product])).values()];
    const sent = new Set(products.map((product) => product.id));
    const request = {
      originalQuery: response.query,
      requirements: response.requirements,
      products,
      selectedProductIds: selectedProducts.map((product) => product.id).slice(0, 4),
      recommendationExplanation: response.explanation && { ...response.explanation, products: response.explanation.products.filter((item) => sent.has(item.productId)) },
      comparison,
      history: messages.slice(-6).map(({ role, content }) => ({ role, content })),
      message: trimmed,
      sessionId: activeSessionId,
      resetSession: resetForRequest
    };
    const parsed = AdvisorRequestSchema.safeParse(request);
    if (!parsed.success) return;
    try {
      const result = await advisor.ask(parsed.data);
      if (token !== localSequence.current) return;
      setAdvisorResponse(result);
      setActiveSessionId(result.sessionId ?? null);
      setResetSessionOnNextRequest(false);
      if (result.reply) setMessages((current) => [...current, { localId: `advisor-${++localId.current}`, role: "user", content: trimmed, citations: [], referencedProductIds: [] }, { localId: `advisor-${++localId.current}`, role: "assistant", content: result.reply!.answer, citations: result.citations ?? [], referencedProductIds: result.reply!.referencedProductIds }]);
      setDraft("");
    } catch {
      // Mutation state renders a recoverable error while preserving reset intent and draft.
    }
  };

  const error = advisor.error;
  const showReset = messages.length > 0 || Boolean(activeSessionId);

  return <section aria-labelledby="advisor-heading" className="bw-advisor mt-8">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="advisor-heading" className="bw-section-title mt-1 text-2xl">Ask about these recommendations</h2></div>
      <div className="flex max-w-sm flex-wrap items-start justify-end gap-3"><p className="bw-muted text-sm leading-6">Answers use only the products and facts in this search.</p>{showReset && <button type="button" onClick={resetAdvisor} className="bw-btn bw-btn-secondary text-xs">Start new conversation</button>}</div>
    </div>
    {messages.length === 0 && !advisorResponse && <div className="mt-5 flex flex-wrap gap-2" aria-label="Suggested advisor questions">{starterQuestions.filter((question) => !/rating/.test(question) || response.products.some((product) => product.rating !== null)).map((question) => <button key={question} type="button" onClick={() => { setDraft(question); void submit(question); }} className="bw-chip">{question}</button>)}</div>}
    <div className="mt-5"><AdvisorMessageList messages={messages} products={response.products} /></div>
    {advisorResponse?.warning && <p role="status" className="bw-notice bw-notice-warning mt-4">{advisorResponse.warning}</p>}
    {error && error.kind !== "aborted" && <p role="alert" className="bw-notice bw-notice-error mt-4">{error.message} <button type="button" onClick={() => void submit()} className="ml-2 font-semibold underline">Try again</button></p>}
    {advisor.isPending && <p role="status" className="bw-notice bw-notice-info mt-4">Writing an answer…</p>}
    {advisorResponse?.reply && <AdvisorAction reply={advisorResponse.reply} selectedCount={selectedProducts.length} onSearch={(query) => { advisor.cancel(); localSequence.current += 1; setMessages([]); setAdvisorResponse(null); setActiveSessionId(null); setResetSessionOnNextRequest(false); onSearch(query); }} onCompare={onCompare} />}
    <AdvisorComposer value={draft} onChange={setDraft} onSubmit={() => void submit()} onCancel={advisor.cancel} isLoading={advisor.isPending} />
  </section>;
}
