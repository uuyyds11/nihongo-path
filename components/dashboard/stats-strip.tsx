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
  const kanaPercent = totalKanaCount > 0 ? Math.round((completedKanaCount / totalKanaCount) * 100) : 0;
  const stats = [
    { label: "连续学习", value: `${streak}`, unit: "天", detail: "保持节奏" },
    { label: "熟练假名", value: `${completedKanaCount}/${totalKanaCount}`, unit: "", detail: `${kanaPercent}% 完成` },
    { label: "到期复习", value: `${dueReviewCount}`, unit: "项", detail: dueReviewCount > 0 ? "建议先处理" : "今天很轻松" },
  ];

  return (
    <section
      className="grid gap-0 overflow-hidden rounded-lg border border-[#d8ddd4] bg-[#fbfcf8] shadow-[0_1px_2px_rgb(29_36_32_/_0.05)] sm:grid-cols-3"
      aria-label="学习统计"
    >
      {stats.map((stat) => (
        <div key={stat.label} className="border-b border-[#e3e7df] p-5 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
          <span className="block text-pretty text-sm font-medium text-[#66716a]">{stat.label}</span>
          <strong className="mt-2 flex items-baseline gap-1 text-3xl font-semibold tabular-nums text-[#1d2420]">
            {stat.value}
            {stat.unit ? <span className="text-sm font-medium text-[#66716a]">{stat.unit}</span> : null}
          </strong>
          <span className="mt-2 block text-sm text-[#7a847d]">{stat.detail}</span>
        </div>
      ))}
    </section>
  );
}
