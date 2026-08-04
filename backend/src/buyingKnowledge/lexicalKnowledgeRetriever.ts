import { normalizeKnowledgeTerm, knowledgeTokens } from "./normalizeKnowledge";
import type { BuiltKnowledgeQuery, KnowledgeCorpusSnapshot, KnowledgeRetrievalHit, KnowledgeRetrievalOptions } from "./types";

export function retrieveKnowledgeLexically(snapshot: KnowledgeCorpusSnapshot, query: BuiltKnowledgeQuery, options: KnowledgeRetrievalOptions = {}): KnowledgeRetrievalHit[] {
  const requestedTopK = Number(options.topK ?? 5); const topK = Number.isFinite(requestedTopK) ? Math.min(10, Math.max(1, Math.trunc(requestedTopK))) : 5; const requestedMinimum = Number(options.minimumScore ?? 3); const minimum = Number.isFinite(requestedMinimum) ? Math.max(0, requestedMinimum) : 3;
  const scored = snapshot.chunks.map((chunk, order) => {
    const title = normalizeKnowledgeTerm(chunk.title); const heading = normalizeKnowledgeTerm(chunk.heading); const content = normalizeKnowledgeTerm(chunk.content); const tags = new Set(chunk.tags.flatMap(knowledgeTokens)); const contentTokens = new Set(knowledgeTokens(content));
    let score = query.category && chunk.category === query.category ? 8 : 0; const matched: string[] = [];
    for (const term of query.terms) {
      let termScore = 0;
      if (tags.has(term)) termScore += 7;
      if (title.split(" ").includes(term)) termScore += 6;
      if (heading.split(" ").includes(term)) termScore += 5;
      if (contentTokens.has(term)) termScore += 1;
      if (query.useCaseTerms.includes(term) && (tags.has(term) || contentTokens.has(term))) termScore += 3;
      if (termScore > 0) { score += termScore; if (matched.length < 16) matched.push(term); }
    }
    for (let index = 0; index < query.terms.length - 1; index += 1) { const phrase = `${query.terms[index]} ${query.terms[index + 1]}`; if ((title.includes(phrase) || heading.includes(phrase) || content.includes(phrase))) score += 4; }
    return { chunk, score, matchedTerms: [...new Set(matched)], order };
  }).filter((hit) => hit.score >= minimum && hit.matchedTerms.length > 0).sort((left, right) => right.score - left.score || left.order - right.order);
  return scored.slice(0, topK).map(({ chunk, score, matchedTerms }) => ({ chunk, score, matchedTerms }));
}
