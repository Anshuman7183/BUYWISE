export function ResultsSkeleton() {
  return (
    <div aria-label="Loading recommendations" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((item) => (
        <div key={item} className="bw-product-card solid-content overflow-hidden">
          <div className="bw-skeleton h-52" />
          <div className="space-y-4 p-5">
            <div className="bw-skeleton h-5 w-4/5 rounded" /><div className="bw-skeleton h-4 w-2/5 rounded" /><div className="bw-skeleton h-10 w-1/2 rounded" /><div className="bw-skeleton h-16 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
