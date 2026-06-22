import type { GrowthDayActivity, GrowthSkill } from "@/lib/growth/types";
import { PremiumSurface } from "@/components/ui/premium-page";

const skillShortLabel: Record<GrowthSkill, string> = {
  review: "复",
  reading: "读",
  listening: "听",
  output: "说",
  pronunciation: "音",
};

export function ActivityTimeline({ activity }: { activity: GrowthDayActivity[] }) {
  return (
    <PremiumSurface>
      <div className="grid gap-4">
      <div>
        <p className="text-sm font-semibold text-red-800">七日活动</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">
          学习节奏是否连起来了。
        </h2>
      </div>
      <div className="grid gap-2 sm:grid-cols-7">
        {activity.map((day) => (
          <article
            key={day.date}
            className="grid min-h-32 gap-3 rounded-[20px] bg-stone-50 p-3 ring-1 ring-black/5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold tabular-nums text-stone-950">
                {day.label}
              </span>
              <span
                className={
                  day.completed
                    ? "size-2 rounded-full bg-red-700"
                    : "size-2 rounded-full bg-stone-300"
                }
                aria-label={day.completed ? "已完成" : "未完成"}
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {day.skills.length === 0 ? (
                <span className="text-sm text-stone-500">无记录</span>
              ) : (
                day.skills.map((skill) => (
                  <span
                    key={skill}
                    className="grid size-7 place-items-center rounded-full bg-white text-xs font-semibold text-stone-800 ring-1 ring-black/5"
                  >
                    {skillShortLabel[skill]}
                  </span>
                ))
              )}
            </div>
            <span className="self-end text-xs text-stone-500">
              {day.evidenceCount > 0 ? `${day.evidenceCount} 条证据` : "等待学习"}
            </span>
          </article>
        ))}
      </div>
      </div>
    </PremiumSurface>
  );
}
