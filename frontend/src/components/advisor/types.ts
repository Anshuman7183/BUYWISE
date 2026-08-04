import type { AdvisorCitation } from "@buywise/contracts";

export type AdvisorDisplayMessage = {
  localId: string;
  role: "user" | "assistant";
  content: string;
  citations: AdvisorCitation[];
  referencedProductIds: string[];
};
