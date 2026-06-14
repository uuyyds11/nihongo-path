export type PronunciationPause = "none" | "short" | "full";

export interface PronunciationPhrase {
  id: string;
  japanese: string;
  reading: string;
  romaji: string;
  meaning: string;
  pauseAfter: PronunciationPause;
  pronunciationNote?: string;
  audioKey: string;
}

export interface PronunciationCoachDefinition {
  knowledgeItemId: string;
  sentence: string;
  reading: string;
  meaning: string;
  normalAudioKey: string;
  slowAudioKey: string;
  rhythmNote: string;
  warnings: string[];
  phrases: PronunciationPhrase[];
}

export const pronunciationCoaches: PronunciationCoachDefinition[] = [
  {
    knowledgeItemId: "speaking-self-introduction",
    sentence: "はじめまして。わたしは りんです。よろしく おねがいします。",
    reading: "はじめまして。わたしは りんです。よろしく おねがいします。",
    meaning: "初次见面。我是林。请多关照。",
    normalAudioKey: "speaking-self-introduction-normal",
    slowAudioKey: "speaking-self-introduction-slow",
    rhythmNote: "每个短句保持均匀节奏，在句号处完整停顿，不要把最后一个音拖长。",
    warnings: [
      "わたしは 中的助词 は 写作「は」，但读作 wa。",
      "おねがいします 的 ね・が・い 要分清，不要挤成一个音。",
    ],
    phrases: [
      {
        id: "hajimemashite",
        japanese: "はじめまして。",
        reading: "はじめまして",
        romaji: "hajimemashite",
        meaning: "初次见面。",
        pauseAfter: "full",
        pronunciationNote: "し 读 shi；末尾 て 短促收住。",
        audioKey: "speaking-self-introduction-phrase-1",
      },
      {
        id: "watashi-wa-rin-desu",
        japanese: "わたしは りんです。",
        reading: "わたしわ りんです",
        romaji: "watashi wa rin desu",
        meaning: "我是林。",
        pauseAfter: "full",
        pronunciationNote: "助词 は 读 wa；です 的 u 很轻，不必读得很重。",
        audioKey: "speaking-self-introduction-phrase-2",
      },
      {
        id: "yoroshiku-onegaishimasu",
        japanese: "よろしく おねがいします。",
        reading: "よろしく おねがいします",
        romaji: "yoroshiku onegaishimasu",
        meaning: "请多关照。",
        pauseAfter: "full",
        pronunciationNote: "保持一拍一拍的节奏，し 读 shi。",
        audioKey: "speaking-self-introduction-phrase-3",
      },
    ],
  },
  {
    knowledgeItemId: "speaking-time-answer",
    sentence: "今何時ですか。三時です。",
    reading: "いま なんじ ですか。さんじ です。",
    meaning: "现在几点？三点。",
    normalAudioKey: "speaking-time-answer-normal",
    slowAudioKey: "speaking-time-answer-slow",
    rhythmNote: "问句在 か 处自然抬起，回答句平稳落下；何時和三時中的 じ 要读清楚。",
    warnings: [
      "なんじ 不要读成 nan-chi，じ 是柔和的 ji 音。",
      "です 的末尾 u 通常很轻，避免读成明显的 desu。",
    ],
    phrases: [
      {
        id: "ima-nanji-desu-ka",
        japanese: "今何時ですか。",
        reading: "いま なんじ ですか",
        romaji: "ima nanji desu ka",
        meaning: "现在几点？",
        pauseAfter: "full",
        pronunciationNote: "か 保持短促，语调轻微上扬。",
        audioKey: "speaking-time-answer-phrase-1",
      },
      {
        id: "sanji-desu",
        japanese: "三時です。",
        reading: "さんじ です",
        romaji: "sanji desu",
        meaning: "三点。",
        pauseAfter: "full",
        pronunciationNote: "さん 的 n 音自然连接到 じ。",
        audioKey: "speaking-time-answer-phrase-2",
      },
    ],
  },
  {
    knowledgeItemId: "speaking-family-routine",
    sentence: "家族は 四人です。六時に 起きます。",
    reading: "かぞくは よにん です。ろくじに おきます。",
    meaning: "家里有四口人。我六点起床。",
    normalAudioKey: "speaking-family-routine-normal",
    slowAudioKey: "speaking-family-routine-slow",
    rhythmNote: "先说家庭人数，再完整停顿说作息；数字与量词、时间与助词要连成节奏组。",
    warnings: [
      "四人固定读 よにん，不读 よんにん。",
      "六時读 ろくじ；助词 に 与前面的时间自然连接。",
      "家族は 的助词 は 读 wa。",
    ],
    phrases: [
      {
        id: "kazoku-wa",
        japanese: "家族は",
        reading: "かぞくわ",
        romaji: "kazoku wa",
        meaning: "说到我的家人",
        pauseAfter: "short",
        pronunciationNote: "助词 は 读 wa，和 かぞく 保持连续。",
        audioKey: "speaking-family-routine-phrase-1",
      },
      {
        id: "yonin-desu",
        japanese: "四人です。",
        reading: "よにん です",
        romaji: "yonin desu",
        meaning: "有四口人。",
        pauseAfter: "full",
        pronunciationNote: "四人是固定读法 よにん。",
        audioKey: "speaking-family-routine-phrase-2",
      },
      {
        id: "rokuji-ni-okimasu",
        japanese: "六時に 起きます。",
        reading: "ろくじに おきます",
        romaji: "rokuji ni okimasu",
        meaning: "六点起床。",
        pauseAfter: "full",
        pronunciationNote: "ろくじに 连续说，き 保持清楚。",
        audioKey: "speaking-family-routine-phrase-3",
      },
    ],
  },
];

const coachByKnowledgeItemId = new Map(
  pronunciationCoaches.map((coach) => [coach.knowledgeItemId, coach]),
);

export function getPronunciationCoach(
  knowledgeItemId: string,
): PronunciationCoachDefinition | undefined {
  return coachByKnowledgeItemId.get(knowledgeItemId);
}

export function getPronunciationAudioPath(audioKey: string): string {
  return `/audio/n5/pronunciation/${encodeURIComponent(audioKey)}.mp3`;
}

