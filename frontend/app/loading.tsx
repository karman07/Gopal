/** Shown instantly while any page's data/JS loads, so navigation never feels frozen. */
export default function Loading() {
  return (
    <section className="section-y" role="status" aria-label="Loading">
      <div className="container-x">
        <div className="mx-auto mb-10 flex max-w-md flex-col items-center gap-4 text-center">
          <span className="size-9 animate-spin rounded-full border-2 border-line border-t-gold" />
          <div className="h-8 w-64 animate-pulse rounded-lg bg-surface" />
          <div className="h-3 w-80 max-w-full animate-pulse rounded bg-surface" />
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-square animate-pulse rounded-2xl bg-surface" />
              <div className="h-3 w-3/4 animate-pulse rounded bg-surface" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-surface" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
