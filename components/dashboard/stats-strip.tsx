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
    { label: "已掌握假名", value: `${completedKanaCount}/${totalKanaCount}` },
    { label: "待复习", value: `${dueReviewCount}` },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-3" aria-label="学习统计">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm">
          <span className="block text-pretty text-sm text-stone-600">{stat.label}</span>
          <strong className="mt-2 block text-3xl font-semibold tabular-nums text-stone-950">{stat.value}</strong>
        </div>
      ))}
    </section>
  );
}
