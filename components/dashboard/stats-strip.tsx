export function StatsStrip({
  streak,
  completedKanaCount,
  totalKanaCount,
  dueReviewCount,
}: {
  streak: number;
  completedKanaCount: number;
  totalKanaCount: number;
  dueReviewCount: number;
}) {
  const stats = [
    { label: "连续学习", value: `${streak} 天` },
    { label: "熟练假名", value: `${completedKanaCount}/${totalKanaCount}` },
    { label: "到期复习", value: `${dueReviewCount}` },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-3" aria-label="学习统计">
      {stats.map((stat) => (
        <article key={stat.label} className="rounded-lg bg-stone-50 p-4 ring-1 ring-stone-200">
          <span className="block text-pretty text-sm text-stone-600">{stat.label}</span>
          <strong className="mt-2 block text-2xl font-semibold tabular-nums text-stone-950">
            {stat.value}
          </strong>
        </article>
      ))}
    </section>
  );
}
