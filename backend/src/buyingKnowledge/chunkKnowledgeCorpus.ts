import { createHash } from "node:crypto";
import { KnowledgeChunkSchema } from "./schemas";
import { normalizeKnowledgeText } from "./normalizeKnowledge";
import type { KnowledgeChunk, KnowledgeCorpusManifest, KnowledgeDocument } from "./types";

export type KnowledgeChunkingOptions = { targetLength?: number; maximumLength?: number };

function hardSplit(value: string, maximum: number): string[] {
  const words = value.split(" "); const parts: string[] = []; let current = "";
  for (const word of words) {
    if (word.length > maximum) { if (current) parts.push(current); for (let index = 0; index < word.length; index += maximum) parts.push(word.slice(index, index + maximum)); current = ""; continue; }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maximum && current) { parts.push(current); current = word; } else current = candidate;
  }
  if (current) parts.push(current); return parts;
}

function splitContent(content: string, target: number, maximum: number): string[] {
  const paragraphs = normalizeKnowledgeText(content).split("\n\n"); const units: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= maximum) { units.push(paragraph); continue; }
    for (const sentence of paragraph.split(/(?<=[.!?])\s+/)) units.push(...(sentence.length <= maximum ? [sentence] : hardSplit(sentence, maximum)));
  }
  const chunks: string[] = []; let current = "";
  for (const unit of units) {
    const candidate = current ? `${current}\n\n${unit}` : unit;
    if (candidate.length > target && current) { chunks.push(current); current = unit; } else current = candidate;
  }
  if (current) chunks.push(current);
  return chunks.flatMap((chunk) => chunk.length <= maximum ? [chunk] : hardSplit(chunk, maximum)).filter(Boolean);
}

export function createKnowledgeChunkId(input: { manifest: KnowledgeCorpusManifest; document: KnowledgeDocument; sectionId: string; chunkIndex: number; content: string }): string {
  const identity = [input.manifest.corpusId, input.manifest.corpusVersion, input.document.documentId, input.document.version, input.sectionId, String(input.chunkIndex), normalizeKnowledgeText(input.content)].join("\n");
  return `kch_${createHash("sha256").update(identity).digest("hex").slice(0, 24)}`;
}

export function chunkKnowledgeCorpus(manifest: KnowledgeCorpusManifest, documents: KnowledgeDocument[], options: KnowledgeChunkingOptions = {}): KnowledgeChunk[] {
  const target = Math.min(900, Math.max(300, options.targetLength ?? 700));
  const maximum = Math.min(1200, Math.max(target, options.maximumLength ?? 1000));
  const chunks: KnowledgeChunk[] = [];
  for (const document of documents) for (const section of document.sections) {
    splitContent(section.content, target, maximum).forEach((content, chunkIndex) => {
      chunks.push(KnowledgeChunkSchema.parse({ chunkId: createKnowledgeChunkId({ manifest, document, sectionId: section.sectionId, chunkIndex, content }), corpusId: manifest.corpusId, corpusVersion: manifest.corpusVersion, documentId: document.documentId, documentVersion: document.version, category: document.category, title: document.title, sectionId: section.sectionId, heading: section.heading, content, tags: [...new Set([...document.tags, ...section.tags])], source: { ...document.source } }));
    });
  }
  return chunks;
}
