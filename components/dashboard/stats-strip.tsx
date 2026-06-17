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
    { label: "连续学习", value: `${streak} 天`, hint: "最近完成的学习日" },
    { label: "熟练假名", value: `${completedKanaCount}/${totalKanaCount}`, hint: "五十音基础进度" },
    { label: "到期复习", value: `${dueReviewCount}`, hint: "今天需要优先处理" },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-3" aria-label="学习统计">
      {stats.map((stat) => (
        <article
          key={stat.label}
          className="rounded-[26px] bg-white p-5 shadow-[0_16px_45px_rgba(15,23,42,0.055)] ring-1 ring-black/5 transition duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:shadow-[0_22px_55px_rgba(15,23,42,0.08)]"
        >
          <span className="block text-pretty text-sm font-medium text-stone-500">{stat.label}</span>
          <strong className="mt-3 block text-4xl font-semibold tracking-tight tabular-nums text-stone-950">
            {stat.value}
          </strong>
          <span className="mt-2 block text-sm text-stone-500">{stat.hint}</span>
        </article>
      ))}
    </section>
  );
}
