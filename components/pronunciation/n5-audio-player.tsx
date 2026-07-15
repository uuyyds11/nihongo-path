import React from "react";
import { Gauge, Volume2 } from "lucide-react";
import { getPronunciationAudioPath } from "@/lib/curriculum/pronunciation-coach";

export function N5AudioPlayer({
  level = "n5",
  audioKey,
  label,
  speed,
  compact = false,
  onEnded,
  onError,
}: {
  level?: "n5" | "n4";
  audioKey: string;
  label: string;
  speed: "normal" | "slow" | "phrase";
  compact?: boolean;
  onEnded?: () => void;
  onError?: () => void;
}) {
  const Icon = speed === "slow" ? Gauge : Volume2;

  return (
    <div className="grid gap-2">
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700">
        <Icon aria-hidden="true" className="size-4 text-red-700" strokeWidth={1.8} />
        {label}
      </span>
      <audio
        className={compact ? "h-10 w-full max-w-72" : "h-11 w-full max-w-80"}
        controls
        controlsList="nodownload noplaybackrate"
        preload="metadata"
        src={getPronunciationAudioPath(level, audioKey)}
        onEnded={onEnded}
        onError={onError}
      >
        当前浏览器无法播放音频。
      </audio>
    </div>
  );
}
