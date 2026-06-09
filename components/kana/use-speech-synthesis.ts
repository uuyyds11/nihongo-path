"use client";

import { useCallback, useState } from "react";
import type { KanaItem } from "@/lib/learning/types";

export type SpeechMessage = { tone: "info" | "error"; text: string } | null;

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [message, setMessage] = useState<SpeechMessage>(null);

  const speak = useCallback((item: KanaItem) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setMessage({ tone: "error", text: "当前浏览器不支持标准音播放。你仍然可以查看发音提示并手动跟读。" });
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(item.hiragana);
    const voices = window.speechSynthesis.getVoices();
    const japaneseVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith("ja"));

    utterance.lang = "ja-JP";
    utterance.rate = 0.78;
    utterance.pitch = 1;

    if (japaneseVoice) {
      utterance.voice = japaneseVoice;
      setMessage(null);
    } else {
      setMessage({ tone: "info", text: "未找到日语语音包，已使用浏览器默认语音。" });
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setMessage({ tone: "error", text: "标准音播放失败。你仍然可以查看发音提示并手动跟读。" });
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  return { isSpeaking, message, speak };
}
