export function NotCovered({ examples, onSelect }: { examples: string[]; onSelect: (query: string) => void }) {
  return <div className="bw-empty">
    <h3 className="bw-section-title text-lg">The demo doesn’t cover this product yet</h3>
    <p className="bw-muted mt-2 text-sm">Try one of the categories it does cover:</p>
    <div className="mt-4 flex flex-wrap justify-center gap-2">{examples.map((example) => <button key={example} type="button" className="bw-chip glass-control glass-control-chip" onClick={() => onSelect(example)}>{example}</button>)}</div>
  </div>;
}
