import { AlertTriangle } from "lucide-react";

export function ResultsWarning({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;

  return (
    <div role="status" className="bw-notice bw-notice-warning mb-6 flex gap-3">
      <AlertTriangle className="mt-0.5 shrink-0" size={17} aria-hidden="true" />
      <div>
        <p className="font-semibold">A note about these results</p>
        <ul className="mt-1 list-disc space-y-1 pl-4">
          {warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      </div>
    </div>
  );
}
