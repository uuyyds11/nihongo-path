export type PronunciationPause = "none" | "short" | "full";

export interface PronunciationMora {
  kana: string;
  romaji: string;
  audioKey: string;
}

export interface PronunciationPracticeGroup {
  label: string;
  moraIndexes: number[];
}

export interface PronunciationPhrase {
  id: string;
  japanese: string;
  reading: string;
  romaji: string;
  meaning: string;
  pauseAfter: PronunciationPause;
  pronunciationNote?: string;
  audioKey: string;
  morae: PronunciationMora[];
  practiceGroups: PronunciationPracticeGroup[];
}

export interface PronunciationCoachDefinition {
  level: "n5" | "n4";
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

function mora(kana: string, romaji: string, audioKey = `kana-${romaji}`): PronunciationMora {
  return { kana, romaji, audioKey };
}

function group(label: string, ...moraIndexes: number[]): PronunciationPracticeGroup {
  return { label, moraIndexes };
}

export const pronunciationCoaches: PronunciationCoachDefinition[] = [
  {
    level: "n5",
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
        morae: [
          mora("は", "ha"),
          mora("じ", "ji", "kana-ji-za"),
          mora("め", "me"),
          mora("ま", "ma"),
          mora("し", "shi"),
          mora("て", "te"),
        ],
        practiceGroups: [
          group("はじめ", 0, 1, 2),
          group("まして", 3, 4, 5),
        ],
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
        morae: [
          mora("わ", "wa"),
          mora("た", "ta"),
          mora("し", "shi"),
          mora("は", "wa"),
          mora("り", "ri"),
          mora("ん", "n"),
          mora("で", "de"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("わたしわ", 0, 1, 2, 3),
          group("りん", 4, 5),
          group("です", 6, 7),
        ],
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
        morae: [
          mora("よ", "yo"),
          mora("ろ", "ro"),
          mora("し", "shi"),
          mora("く", "ku"),
          mora("お", "o"),
          mora("ね", "ne"),
          mora("が", "ga"),
          mora("い", "i"),
          mora("し", "shi"),
          mora("ま", "ma"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("よろしく", 0, 1, 2, 3),
          group("おねがい", 4, 5, 6, 7),
          group("します", 8, 9, 10),
        ],
      },
    ],
  },
  {
    level: "n5",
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
        morae: [
          mora("い", "i"),
          mora("ま", "ma"),
          mora("な", "na"),
          mora("ん", "n"),
          mora("じ", "ji", "kana-ji-za"),
          mora("で", "de"),
          mora("す", "su"),
          mora("か", "ka"),
        ],
        practiceGroups: [
          group("いま", 0, 1),
          group("なんじ", 2, 3, 4),
          group("ですか", 5, 6, 7),
        ],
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
        morae: [
          mora("さ", "sa"),
          mora("ん", "n"),
          mora("じ", "ji", "kana-ji-za"),
          mora("で", "de"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("さんじ", 0, 1, 2),
          group("です", 3, 4),
        ],
      },
    ],
  },
  {
    level: "n5",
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
        morae: [
          mora("か", "ka"),
          mora("ぞ", "zo"),
          mora("く", "ku"),
          mora("は", "wa"),
        ],
        practiceGroups: [
          group("かぞく", 0, 1, 2),
          group("わ", 3),
        ],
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
        morae: [
          mora("よ", "yo"),
          mora("に", "ni"),
          mora("ん", "n"),
          mora("で", "de"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("よにん", 0, 1, 2),
          group("です", 3, 4),
        ],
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
        morae: [
          mora("ろ", "ro"),
          mora("く", "ku"),
          mora("じ", "ji", "kana-ji-za"),
          mora("に", "ni"),
          mora("お", "o"),
          mora("き", "ki"),
          mora("ま", "ma"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("ろくじに", 0, 1, 2, 3),
          group("おきます", 4, 5, 6, 7),
        ],
      },
    ],
  },
  {
    level: "n4",
    knowledgeItemId: "speaking-daily-sequence-n4",
    sentence: "起きて、朝ごはんを食べます。",
    reading: "おきて、あさごはんを たべます。",
    meaning: "起床后吃早饭。",
    normalAudioKey: "speaking-daily-sequence-n4-normal",
    slowAudioKey: "speaking-daily-sequence-n4-slow",
    rhythmNote: "在て形后轻停一下，再自然接上后一个动作。",
    warnings: ["起きて的「き」要清楚；助词「を」读作 o。"],
    phrases: [
      {
        id: "n4-okite",
        japanese: "起きて",
        reading: "おきて",
        romaji: "okite",
        meaning: "起床后",
        pauseAfter: "short",
        audioKey: "speaking-daily-sequence-n4-phrase-1",
        morae: [mora("お", "o"), mora("き", "ki"), mora("て", "te")],
        practiceGroups: [group("おきて", 0, 1, 2)],
      },
      {
        id: "n4-asagohan-o-tabemasu",
        japanese: "朝ごはんを食べます",
        reading: "あさごはんを たべます",
        romaji: "asagohan o tabemasu",
        meaning: "吃早饭",
        pauseAfter: "full",
        audioKey: "speaking-daily-sequence-n4-phrase-2",
        morae: [
          mora("あ", "a"),
          mora("さ", "sa"),
          mora("ご", "go"),
          mora("は", "ha"),
          mora("ん", "n"),
          mora("を", "o", "kana-o"),
          mora("た", "ta"),
          mora("べ", "be"),
          mora("ま", "ma"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("あさごはんを", 0, 1, 2, 3, 4, 5),
          group("たべます", 6, 7, 8, 9),
        ],
      },
    ],
  },
  {
    level: "n4",
    knowledgeItemId: "speaking-past-negative-n4",
    sentence: "昨日はテレビを見ませんでした。",
    reading: "きのうは テレビを みませんでした。",
    meaning: "昨天没有看电视。",
    normalAudioKey: "speaking-past-negative-n4-normal",
    slowAudioKey: "speaking-past-negative-n4-slow",
    rhythmNote: "先说时间主题，再完整读出过去否定，不在ません中间停顿。",
    warnings: ["昨日的长音「のう」要保留；助词「は」读 wa。"],
    phrases: [
      {
        id: "n4-kinou-wa",
        japanese: "昨日は",
        reading: "きのうは",
        romaji: "kinou wa",
        meaning: "昨天",
        pauseAfter: "short",
        audioKey: "speaking-past-negative-n4-phrase-1",
        morae: [
          mora("き", "ki"),
          mora("の", "no"),
          mora("う", "u"),
          mora("は", "wa"),
        ],
        practiceGroups: [group("きのうは", 0, 1, 2, 3)],
      },
      {
        id: "n4-terebi-o-mimasendeshita",
        japanese: "テレビを見ませんでした",
        reading: "テレビを みませんでした",
        romaji: "terebi o mimasen deshita",
        meaning: "没有看电视",
        pauseAfter: "full",
        audioKey: "speaking-past-negative-n4-phrase-2",
        morae: [
          mora("て", "te"),
          mora("れ", "re"),
          mora("び", "bi"),
          mora("を", "o", "kana-o"),
          mora("み", "mi"),
          mora("ま", "ma"),
          mora("せ", "se"),
          mora("ん", "n"),
          mora("で", "de"),
          mora("し", "shi"),
          mora("た", "ta"),
        ],
        practiceGroups: [
          group("テレビを", 0, 1, 2, 3),
          group("みませんでした", 4, 5, 6, 7, 8, 9, 10),
        ],
      },
    ],
  },
  {
    level: "n4",
    knowledgeItemId: "speaking-experience-answer-n4",
    sentence: "はい、一度行ったことがあります。",
    reading: "はい、いちど いったことが あります。",
    meaning: "是的，我去过一次。",
    normalAudioKey: "speaking-experience-answer-n4-normal",
    slowAudioKey: "speaking-experience-answer-n4-slow",
    rhythmNote: "一度后轻停，促音「っ」占一拍但不发元音。",
    warnings: ["行った中的小「っ」要短暂停住；あります不要拖长。"],
    phrases: [
      {
        id: "n4-hai-ichido",
        japanese: "はい、一度",
        reading: "はい、いちど",
        romaji: "hai, ichido",
        meaning: "是的，一次",
        pauseAfter: "short",
        audioKey: "speaking-experience-answer-n4-phrase-1",
        morae: [
          mora("は", "ha"),
          mora("い", "i"),
          mora("い", "i"),
          mora("ち", "chi"),
          mora("ど", "do"),
        ],
        practiceGroups: [
          group("はい", 0, 1),
          group("いちど", 2, 3, 4),
        ],
      },
      {
        id: "n4-itta-koto-ga-arimasu",
        japanese: "行ったことがあります",
        reading: "いったことが あります",
        romaji: "itta koto ga arimasu",
        meaning: "曾经去过",
        pauseAfter: "full",
        audioKey: "speaking-experience-answer-n4-phrase-2",
        morae: [
          mora("い", "i"),
          mora("っ", "pause", "kana-tsu"),
          mora("た", "ta"),
          mora("こ", "ko"),
          mora("と", "to"),
          mora("が", "ga"),
          mora("あ", "a"),
          mora("り", "ri"),
          mora("ま", "ma"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("いったことが", 0, 1, 2, 3, 4, 5),
          group("あります", 6, 7, 8, 9),
        ],
      },
    ],
  },
  {
    level: "n4",
    knowledgeItemId: "speaking-future-plan-n4",
    sentence: "来週、京都へ行くつもりです。",
    reading: "らいしゅう、きょうとへ いくつもりです。",
    meaning: "我打算下周去京都。",
    normalAudioKey: "speaking-future-plan-n4-normal",
    slowAudioKey: "speaking-future-plan-n4-slow",
    rhythmNote: "时间后轻停，拗音「しゅ」「きょ」各算一拍。",
    warnings: ["助词「へ」读作 e；つもり保持四个清楚的音拍。"],
    phrases: [
      {
        id: "n4-raishuu-kyouto-e",
        japanese: "来週、京都へ",
        reading: "らいしゅう、きょうとへ",
        romaji: "raishuu, kyouto e",
        meaning: "下周去京都",
        pauseAfter: "short",
        audioKey: "speaking-future-plan-n4-phrase-1",
        morae: [
          mora("ら", "ra"),
          mora("い", "i"),
          mora("しゅ", "shu", "kana-shu"),
          mora("う", "u"),
          mora("きょ", "kyo", "kana-kyo"),
          mora("う", "u"),
          mora("と", "to"),
          mora("へ", "e", "kana-e"),
        ],
        practiceGroups: [
          group("らいしゅう", 0, 1, 2, 3),
          group("きょうとへ", 4, 5, 6, 7),
        ],
      },
      {
        id: "n4-iku-tsumori-desu",
        japanese: "行くつもりです",
        reading: "いくつもりです",
        romaji: "iku tsumori desu",
        meaning: "打算去",
        pauseAfter: "full",
        audioKey: "speaking-future-plan-n4-phrase-2",
        morae: [
          mora("い", "i"),
          mora("く", "ku"),
          mora("つ", "tsu"),
          mora("も", "mo"),
          mora("り", "ri"),
          mora("で", "de"),
          mora("す", "su"),
        ],
        practiceGroups: [
          group("いく", 0, 1),
          group("つもりです", 2, 3, 4, 5, 6),
        ],
      },
    ],
  },
  {
    level: "n4",
    knowledgeItemId: "speaking-ask-permission-n4",
    sentence: "ここに座ってもいいですか。",
    reading: "ここに すわっても いいですか。",
    meaning: "我可以坐这里吗？",
    normalAudioKey: "speaking-ask-permission-n4-normal",
    slowAudioKey: "speaking-ask-permission-n4-slow",
    rhythmNote: "地点和动作自然连接，句末「か」轻微上扬。",
    warnings: ["座って中的促音占一拍；てもいい不要断成三个孤立单词。"],
    phrases: [
      {
        id: "n4-koko-ni",
        japanese: "ここに",
        reading: "ここに",
        romaji: "koko ni",
        meaning: "在这里",
        pauseAfter: "short",
        audioKey: "speaking-ask-permission-n4-phrase-1",
        morae: [mora("こ", "ko"), mora("こ", "ko"), mora("に", "ni")],
        practiceGroups: [group("ここに", 0, 1, 2)],
      },
      {
        id: "n4-suwattemo-ii-desu-ka",
        japanese: "座ってもいいですか",
        reading: "すわっても いいですか",
        romaji: "suwattemo ii desu ka",
        meaning: "可以坐吗",
        pauseAfter: "full",
        audioKey: "speaking-ask-permission-n4-phrase-2",
        morae: [
          mora("す", "su"),
          mora("わ", "wa"),
          mora("っ", "pause", "kana-tsu"),
          mora("て", "te"),
          mora("も", "mo"),
          mora("い", "i"),
          mora("い", "i"),
          mora("で", "de"),
          mora("す", "su"),
          mora("か", "ka"),
        ],
        practiceGroups: [
          group("すわっても", 0, 1, 2, 3, 4),
          group("いいですか", 5, 6, 7, 8, 9),
        ],
      },
    ],
  },
  {
    level: "n4",
    knowledgeItemId: "speaking-explain-obligation-n4",
    sentence: "九時までに帰らなければなりません。",
    reading: "くじまでに かえらなければ なりません。",
    meaning: "必须在九点前回去。",
    normalAudioKey: "speaking-explain-obligation-n4-normal",
    slowAudioKey: "speaking-explain-obligation-n4-slow",
    rhythmNote: "先读清截止时间，再把长语法块分成两小段。",
    warnings: ["九時读「くじ」；なければ和なりません之间可以轻停。"],
    phrases: [
      {
        id: "n4-kuji-made-ni",
        japanese: "九時までに",
        reading: "くじまでに",
        romaji: "kuji made ni",
        meaning: "在九点之前",
        pauseAfter: "short",
        audioKey: "speaking-explain-obligation-n4-phrase-1",
        morae: [
          mora("く", "ku"),
          mora("じ", "ji", "kana-ji-za"),
          mora("ま", "ma"),
          mora("で", "de"),
          mora("に", "ni"),
        ],
        practiceGroups: [
          group("くじ", 0, 1),
          group("までに", 2, 3, 4),
        ],
      },
      {
        id: "n4-kaeranakereba-narimasen",
        japanese: "帰らなければなりません",
        reading: "かえらなければ なりません",
        romaji: "kaeranakereba narimasen",
        meaning: "必须回去",
        pauseAfter: "full",
        audioKey: "speaking-explain-obligation-n4-phrase-2",
        morae: [
          mora("か", "ka"),
          mora("え", "e"),
          mora("ら", "ra"),
          mora("な", "na"),
          mora("け", "ke"),
          mora("れ", "re"),
          mora("ば", "ba"),
          mora("な", "na"),
          mora("り", "ri"),
          mora("ま", "ma"),
          mora("せ", "se"),
          mora("ん", "n"),
        ],
        practiceGroups: [
          group("かえらなければ", 0, 1, 2, 3, 4, 5, 6),
          group("なりません", 7, 8, 9, 10, 11),
        ],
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

export function getPronunciationAudioPath(
  level: "n5" | "n4",
  audioKey: string,
): string {
  return `/audio/${level}/pronunciation/${encodeURIComponent(audioKey)}.mp3`;
}

export function getPronunciationMoraAudioPath(audioKey: string): string {
  return `/audio/kana/${encodeURIComponent(audioKey)}.mp3`;
}
