import { Volume2 } from "lucide-react";

export function getKanaAudioSrc(audioKey: string) {
  return `/audio/kana/${encodeURIComponent(audioKey)}.mp3`;
}

export function KanaAudioPlayer({
  audioKey,
  compact = false,
}: {
  audioKey: string;
  compact?: boolean;
}) {
  return (
    <div className="grid justify-items-center gap-2">
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700">
        <Volume2 aria-hidden="true" className="size-4 text-red-700" strokeWidth={1.8} />
        播放标准音
      </span>
      <audio
        className={compact ? "h-10 w-64 max-w-full" : "h-11 w-72 max-w-full"}
        controls
        controlsList="nodownload noplaybackrate"
        preload="metadata"
        src={getKanaAudioSrc(audioKey)}
      >
        当前浏览器无法播放音频。
      </audio>
    </div>
  );
}
