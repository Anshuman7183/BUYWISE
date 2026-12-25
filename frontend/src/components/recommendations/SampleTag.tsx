import type { Product } from "@buywise/contracts";

/** Marks a made-up product, wherever its name is shown. */
export function SampleTag({ product }: { product: Product }) {
  return product.source === "mock" ? <> <span className="bw-tag bw-sample">Sample</span></> : null;
}
