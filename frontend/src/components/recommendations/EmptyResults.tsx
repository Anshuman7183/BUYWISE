import { SearchX } from "lucide-react";

export function EmptyResults({ message = "No products matched this request." }: { message?: string }) {
  return (
    <div className="bw-empty">
      <SearchX className="bw-muted mx-auto" size={30} aria-hidden="true" />
      <h3 className="bw-section-title mt-4 text-lg">Nothing to show yet</h3>
      <p className="bw-muted mx-auto mt-2 max-w-md text-sm leading-6">{message} Try adjusting the request or searching for another product category.</p>
    </div>
  );
}
