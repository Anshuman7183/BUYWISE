import type { Product } from "@buywise/contracts";
import { SampleTag } from "../recommendations/SampleTag";
import { AdvisorCitationList } from "./citations";
import type { AdvisorDisplayMessage } from "./types";

export function AdvisorMessageList({ messages, products }: { messages: AdvisorDisplayMessage[]; products: Product[] }) {
  const byId = new Map(products.map((product) => [product.id, product]));
  return <div className="min-w-0 space-y-3" aria-live="polite" aria-label="Advisor conversation">
    {messages.map((message) => <article key={message.localId} aria-label={message.role === "user" ? "User message" : "Assistant message"} className={`bw-message ${message.role === "user" ? "bw-message-user" : "bw-message-assistant"}`}>
      <p className="bw-muted mb-1 text-[11px] font-semibold uppercase tracking-wide">{message.role === "user" ? "You" : "BUYWISE"}</p>
      <p className="whitespace-pre-wrap break-words">{message.content}</p>
      {message.role === "assistant" && <>
        {message.referencedProductIds.filter((id) => byId.has(id)).length > 0 && <div className="mt-3 flex flex-wrap gap-2" aria-label="Referenced products">{message.referencedProductIds.filter((id) => byId.has(id)).map((id) => byId.get(id)!.source === "mock" ? <span key={id} className="bw-chip">{byId.get(id)!.title}<SampleTag product={byId.get(id)!} /></span> : <a key={id} href={byId.get(id)!.productUrl} target="_blank" rel="noopener noreferrer" className="bw-chip bw-accent">{byId.get(id)!.title}</a>)}</div>}
        {message.citations.length > 0 && <AdvisorCitationList citations={message.citations} />}
      </>}
    </article>)}
  </div>;
}
