import { Laptop } from "lucide-react";

export const laptopExampleQuery = "Best laptop under ₹70,000 for coding and college";

export function CategoryLaunchers({ onSelect }: { onSelect: (query: string) => void }) {
  return <section aria-labelledby="category-launchers-heading" className="bw-home-section">
    <div className="mb-4"><p className="bw-eyebrow">Start with a decision</p><h2 id="category-launchers-heading" className="bw-section-title mt-1 text-2xl">Shop by category</h2></div>
    <button type="button" className="bw-category-launcher glass-control glass-control-floating" onClick={() => onSelect(laptopExampleQuery)}><span className="bw-category-icon"><Laptop size={20} aria-hidden="true" /></span><span className="text-left"><span className="block font-semibold">Laptops</span><span className="bw-muted mt-1 block text-sm">Coding, college and everyday work</span><span className="bw-accent mt-2 block text-xs font-semibold">Under ₹70,000 · edit before searching</span></span></button>
  </section>;
}
