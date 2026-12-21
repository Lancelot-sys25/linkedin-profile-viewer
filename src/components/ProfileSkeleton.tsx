export function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-6 animate-pulse"
    >
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Fetching LinkedIn profile data... This usually takes 5–12 seconds on a fresh lookup.
      </p>

      {/* Header skeleton */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-20 w-20 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="space-y-2.5 w-full">
            <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>

      {/* Experience skeleton */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
        {[1, 2].map((item) => (
          <div key={item} className="flex gap-4">
            <div className="h-10 w-10 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="space-y-2 w-full">
              <div className="h-4 w-52 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        ))}
      </div>

      {/* Skills skeleton */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <div className="h-5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((chip) => (
            <div
              key={chip}
              className="h-7 w-24 rounded-full bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      </div>
    </div>
  );
}