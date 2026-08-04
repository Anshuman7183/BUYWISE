import { Search } from "lucide-react";

const examples = [
  "Best laptop under ₹70,000 for coding and gaming",
  "Lightweight laptop for college with long battery life",
  "Noise-cancelling headphones under ₹10,000",
  "Best monitor for programming and content creation"
];

export function ExampleQueries({ onSelect }: { onSelect: (query: string) => void }) {
  return (
    <div className="mt-5">
      <p className="bw-muted mb-2 text-xs font-semibold uppercase tracking-[0.14em]">Try an example</p>
      <div className="flex flex-wrap gap-2">
        {examples.map((example) => (
          <button
            type="button"
            key={example}
            onClick={() => onSelect(example)}
            className="bw-chip glass-control glass-control-chip text-left"
          >
            <Search size={13} aria-hidden="true" />
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
