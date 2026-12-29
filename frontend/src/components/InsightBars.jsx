export default function InsightBars({ title, subtitle, rows, number, color = 'bg-[#2B362E]' }) {
  const maximum = Math.max(1, ...rows.map(({ count }) => count));

  return (
    <article className="min-w-0 rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-[#2B362E] sm:text-lg">{title}</h2>
      <p className="mt-2 text-sm text-[#1C221E]/75">{subtitle}</p>
      <ul className="mt-4 space-y-4">
        {rows.map(({ key, label, count }) => (
          <li key={key}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 break-words text-[#1C221E]"><bdi dir="auto">{label}</bdi></span>
              <strong className="tabular-nums text-[#2B362E]" dir="ltr">{number(count)}</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#FAF9F5]" aria-hidden="true">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${(count / maximum) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}
