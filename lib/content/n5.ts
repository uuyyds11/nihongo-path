import type { GrammarPoint, VocabularyItem } from "@/lib/learning/types";

export const n5Vocabulary: VocabularyItem[] = [
  { id: "word-watashi", kana: "わたし", kanji: "私", romaji: "watashi", meaning: "我；我自己", example: "わたしは がくせいです。" },
  { id: "word-nihongo", kana: "にほんご", kanji: "日本語", romaji: "nihongo", meaning: "日语", example: "にほんごを べんきょうします。" },
  { id: "word-gakusei", kana: "がくせい", kanji: "学生", romaji: "gakusei", meaning: "学生", example: "わたしは がくせいです。" },
  { id: "word-sensei", kana: "せんせい", kanji: "先生", romaji: "sensei", meaning: "老师", example: "たなかさんは せんせいです。" },
  { id: "word-hon", kana: "ほん", kanji: "本", romaji: "hon", meaning: "书", example: "これは ほんです。" },
  { id: "word-mizu", kana: "みず", kanji: "水", romaji: "mizu", meaning: "水", example: "みずを のみます。" },
  { id: "word-neko", kana: "ねこ", kanji: "猫", romaji: "neko", meaning: "猫", example: "ねこが います。" },
  { id: "word-inu", kana: "いぬ", kanji: "犬", romaji: "inu", meaning: "狗", example: "いぬが います。" },
  { id: "word-kore", kana: "これ", romaji: "kore", meaning: "这个", example: "これは ほんです。" },
  { id: "word-sore", kana: "それ", romaji: "sore", meaning: "那个", example: "それは みずです。" }
];

export const n5Grammar: GrammarPoint[] = [
  {
    id: "grammar-desu",
    title: "です",
    pattern: "A は B です",
    meaning: "A 是 B",
    explanation: "用 です 构成礼貌的基础判断句。",
    example: "わたしは がくせいです。"
  },
  {
    id: "grammar-wa",
    title: "は（主题助词）",
    pattern: "A は ...",
    meaning: "关于 A",
    explanation: "助词 は 用来提示主题。写作 は，但读作 wa。",
    example: "これは ほんです。"
  },
  {
    id: "grammar-wo",
    title: "を（宾语助词）",
    pattern: "A を verb",
    meaning: "对 A 做某个动作",
    explanation: "助词 を 用来标记直接宾语，通常读作 o。",
    example: "みずを のみます。"
  }
];
