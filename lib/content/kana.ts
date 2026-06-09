import type { KanaItem, KanaSoundType } from "@/lib/learning/types";

type KanaSeed = {
  id: string;
  hiragana: string;
  katakana: string;
  romaji: string;
  hint: string;
  soundType: KanaSoundType;
};

const rowSeeds: Array<{ name: string; items: KanaSeed[] }> = [
  {
    name: "あ行",
    items: [
      { id: "kana-a", hiragana: "あ", katakana: "ア", romaji: "a", hint: "开口元音 a", soundType: "清音" },
      { id: "kana-i", hiragana: "い", katakana: "イ", romaji: "i", hint: "短促的 i", soundType: "清音" },
      { id: "kana-u", hiragana: "う", katakana: "ウ", romaji: "u", hint: "轻柔的 u", soundType: "清音" },
      { id: "kana-e", hiragana: "え", katakana: "エ", romaji: "e", hint: "短促的 e", soundType: "清音" },
      { id: "kana-o", hiragana: "お", katakana: "オ", romaji: "o", hint: "圆口的 o", soundType: "清音" },
    ],
  },
  {
    name: "か行",
    items: [
      { id: "kana-ka", hiragana: "か", katakana: "カ", romaji: "ka", hint: "k 加 a", soundType: "清音" },
      { id: "kana-ki", hiragana: "き", katakana: "キ", romaji: "ki", hint: "k 加 i", soundType: "清音" },
      { id: "kana-ku", hiragana: "く", katakana: "ク", romaji: "ku", hint: "k 加 u", soundType: "清音" },
      { id: "kana-ke", hiragana: "け", katakana: "ケ", romaji: "ke", hint: "k 加 e", soundType: "清音" },
      { id: "kana-ko", hiragana: "こ", katakana: "コ", romaji: "ko", hint: "k 加 o", soundType: "清音" },
    ],
  },
  {
    name: "さ行",
    items: [
      { id: "kana-sa", hiragana: "さ", katakana: "サ", romaji: "sa", hint: "s 加 a", soundType: "清音" },
      { id: "kana-shi", hiragana: "し", katakana: "シ", romaji: "shi", hint: "读作 shi", soundType: "清音" },
      { id: "kana-su", hiragana: "す", katakana: "ス", romaji: "su", hint: "s 加 u", soundType: "清音" },
      { id: "kana-se", hiragana: "せ", katakana: "セ", romaji: "se", hint: "s 加 e", soundType: "清音" },
      { id: "kana-so", hiragana: "そ", katakana: "ソ", romaji: "so", hint: "s 加 o", soundType: "清音" },
    ],
  },
  {
    name: "た行",
    items: [
      { id: "kana-ta", hiragana: "た", katakana: "タ", romaji: "ta", hint: "t 加 a", soundType: "清音" },
      { id: "kana-chi", hiragana: "ち", katakana: "チ", romaji: "chi", hint: "读作 chi", soundType: "清音" },
      { id: "kana-tsu", hiragana: "つ", katakana: "ツ", romaji: "tsu", hint: "读作 tsu", soundType: "清音" },
      { id: "kana-te", hiragana: "て", katakana: "テ", romaji: "te", hint: "t 加 e", soundType: "清音" },
      { id: "kana-to", hiragana: "と", katakana: "ト", romaji: "to", hint: "t 加 o", soundType: "清音" },
    ],
  },
  {
    name: "な行",
    items: [
      { id: "kana-na", hiragana: "な", katakana: "ナ", romaji: "na", hint: "n 加 a", soundType: "清音" },
      { id: "kana-ni", hiragana: "に", katakana: "ニ", romaji: "ni", hint: "n 加 i", soundType: "清音" },
      { id: "kana-nu", hiragana: "ぬ", katakana: "ヌ", romaji: "nu", hint: "n 加 u", soundType: "清音" },
      { id: "kana-ne", hiragana: "ね", katakana: "ネ", romaji: "ne", hint: "n 加 e", soundType: "清音" },
      { id: "kana-no", hiragana: "の", katakana: "ノ", romaji: "no", hint: "n 加 o", soundType: "清音" },
    ],
  },
  {
    name: "は行",
    items: [
      { id: "kana-ha", hiragana: "は", katakana: "ハ", romaji: "ha", hint: "h 加 a", soundType: "清音" },
      { id: "kana-hi", hiragana: "ひ", katakana: "ヒ", romaji: "hi", hint: "h 加 i", soundType: "清音" },
      { id: "kana-fu", hiragana: "ふ", katakana: "フ", romaji: "fu", hint: "轻柔的 fu", soundType: "清音" },
      { id: "kana-he", hiragana: "へ", katakana: "ヘ", romaji: "he", hint: "h 加 e", soundType: "清音" },
      { id: "kana-ho", hiragana: "ほ", katakana: "ホ", romaji: "ho", hint: "h 加 o", soundType: "清音" },
    ],
  },
  {
    name: "ま行",
    items: [
      { id: "kana-ma", hiragana: "ま", katakana: "マ", romaji: "ma", hint: "m 加 a", soundType: "清音" },
      { id: "kana-mi", hiragana: "み", katakana: "ミ", romaji: "mi", hint: "m 加 i", soundType: "清音" },
      { id: "kana-mu", hiragana: "む", katakana: "ム", romaji: "mu", hint: "m 加 u", soundType: "清音" },
      { id: "kana-me", hiragana: "め", katakana: "メ", romaji: "me", hint: "m 加 e", soundType: "清音" },
      { id: "kana-mo", hiragana: "も", katakana: "モ", romaji: "mo", hint: "m 加 o", soundType: "清音" },
    ],
  },
  {
    name: "や行",
    items: [
      { id: "kana-ya", hiragana: "や", katakana: "ヤ", romaji: "ya", hint: "y 加 a", soundType: "清音" },
      { id: "kana-yu", hiragana: "ゆ", katakana: "ユ", romaji: "yu", hint: "y 加 u", soundType: "清音" },
      { id: "kana-yo", hiragana: "よ", katakana: "ヨ", romaji: "yo", hint: "y 加 o", soundType: "清音" },
    ],
  },
  {
    name: "ら行",
    items: [
      { id: "kana-ra", hiragana: "ら", katakana: "ラ", romaji: "ra", hint: "轻弹 r 加 a", soundType: "清音" },
      { id: "kana-ri", hiragana: "り", katakana: "リ", romaji: "ri", hint: "轻弹 r 加 i", soundType: "清音" },
      { id: "kana-ru", hiragana: "る", katakana: "ル", romaji: "ru", hint: "轻弹 r 加 u", soundType: "清音" },
      { id: "kana-re", hiragana: "れ", katakana: "レ", romaji: "re", hint: "轻弹 r 加 e", soundType: "清音" },
      { id: "kana-ro", hiragana: "ろ", katakana: "ロ", romaji: "ro", hint: "轻弹 r 加 o", soundType: "清音" },
    ],
  },
  {
    name: "わ行",
    items: [
      { id: "kana-wa", hiragana: "わ", katakana: "ワ", romaji: "wa", hint: "w 加 a", soundType: "清音" },
      { id: "kana-wo", hiragana: "を", katakana: "ヲ", romaji: "wo", hint: "宾语助词，通常读作 o", soundType: "清音" },
      { id: "kana-n", hiragana: "ん", katakana: "ン", romaji: "n", hint: "独立鼻音 n", soundType: "清音" },
    ],
  },
  {
    name: "が行",
    items: [
      { id: "kana-ga", hiragana: "が", katakana: "ガ", romaji: "ga", hint: "g 加 a 的浊音", soundType: "浊音" },
      { id: "kana-gi", hiragana: "ぎ", katakana: "ギ", romaji: "gi", hint: "g 加 i 的浊音", soundType: "浊音" },
      { id: "kana-gu", hiragana: "ぐ", katakana: "グ", romaji: "gu", hint: "g 加 u 的浊音", soundType: "浊音" },
      { id: "kana-ge", hiragana: "げ", katakana: "ゲ", romaji: "ge", hint: "g 加 e 的浊音", soundType: "浊音" },
      { id: "kana-go", hiragana: "ご", katakana: "ゴ", romaji: "go", hint: "g 加 o 的浊音", soundType: "浊音" },
    ],
  },
  {
    name: "ざ行",
    items: [
      { id: "kana-za", hiragana: "ざ", katakana: "ザ", romaji: "za", hint: "z 加 a 的浊音", soundType: "浊音" },
      { id: "kana-ji-za", hiragana: "じ", katakana: "ジ", romaji: "ji", hint: "ざ行的 ji", soundType: "浊音" },
      { id: "kana-zu-za", hiragana: "ず", katakana: "ズ", romaji: "zu", hint: "ざ行的 zu", soundType: "浊音" },
      { id: "kana-ze", hiragana: "ぜ", katakana: "ゼ", romaji: "ze", hint: "z 加 e 的浊音", soundType: "浊音" },
      { id: "kana-zo", hiragana: "ぞ", katakana: "ゾ", romaji: "zo", hint: "z 加 o 的浊音", soundType: "浊音" },
    ],
  },
  {
    name: "だ行",
    items: [
      { id: "kana-da", hiragana: "だ", katakana: "ダ", romaji: "da", hint: "d 加 a 的浊音", soundType: "浊音" },
      { id: "kana-ji-da", hiragana: "ぢ", katakana: "ヂ", romaji: "ji", hint: "だ行的 ji，现代日语较少见", soundType: "浊音" },
      { id: "kana-zu-da", hiragana: "づ", katakana: "ヅ", romaji: "zu", hint: "だ行的 zu，现代日语较少见", soundType: "浊音" },
      { id: "kana-de", hiragana: "で", katakana: "デ", romaji: "de", hint: "d 加 e 的浊音", soundType: "浊音" },
      { id: "kana-do", hiragana: "ど", katakana: "ド", romaji: "do", hint: "d 加 o 的浊音", soundType: "浊音" },
    ],
  },
  {
    name: "ば行",
    items: [
      { id: "kana-ba", hiragana: "ば", katakana: "バ", romaji: "ba", hint: "b 加 a 的浊音", soundType: "浊音" },
      { id: "kana-bi", hiragana: "び", katakana: "ビ", romaji: "bi", hint: "b 加 i 的浊音", soundType: "浊音" },
      { id: "kana-bu", hiragana: "ぶ", katakana: "ブ", romaji: "bu", hint: "b 加 u 的浊音", soundType: "浊音" },
      { id: "kana-be", hiragana: "べ", katakana: "ベ", romaji: "be", hint: "b 加 e 的浊音", soundType: "浊音" },
      { id: "kana-bo", hiragana: "ぼ", katakana: "ボ", romaji: "bo", hint: "b 加 o 的浊音", soundType: "浊音" },
    ],
  },
  {
    name: "ぱ行",
    items: [
      { id: "kana-pa", hiragana: "ぱ", katakana: "パ", romaji: "pa", hint: "p 加 a 的半浊音", soundType: "半浊音" },
      { id: "kana-pi", hiragana: "ぴ", katakana: "ピ", romaji: "pi", hint: "p 加 i 的半浊音", soundType: "半浊音" },
      { id: "kana-pu", hiragana: "ぷ", katakana: "プ", romaji: "pu", hint: "p 加 u 的半浊音", soundType: "半浊音" },
      { id: "kana-pe", hiragana: "ぺ", katakana: "ペ", romaji: "pe", hint: "p 加 e 的半浊音", soundType: "半浊音" },
      { id: "kana-po", hiragana: "ぽ", katakana: "ポ", romaji: "po", hint: "p 加 o 的半浊音", soundType: "半浊音" },
    ],
  },
];

function buildPronunciationFields(item: KanaSeed) {
  const soundDescription = item.soundType === "清音"
    ? "清音，一拍完成，声音保持短促干净。"
    : item.soundType === "浊音"
      ? "浊音，要让声带参与振动，但不要拖成长音。"
      : "半浊音，双唇轻合后弹开，保持短促的一拍。";

  return {
    pronunciationHint: `${item.hiragana} / ${item.katakana} 读作 ${item.romaji}。${soundDescription}`,
    mouthShape: mouthShapeFor(item.romaji),
    commonMistake: commonMistakeFor(item),
    audioKey: item.id,
  };
}

function mouthShapeFor(romaji: string) {
  if (romaji.endsWith("a")) return "嘴巴自然张开，发音短促，不要拖长。";
  if (romaji.endsWith("i")) return "嘴角略向两侧，声音轻短，避免读成中文长音。";
  if (romaji.endsWith("u")) return "嘴唇放松微收，声音轻，不要明显撅嘴。";
  if (romaji.endsWith("e")) return "开口比 i 大一些，保持一拍完成。";
  if (romaji.endsWith("o")) return "嘴唇自然成圆形，短促收住。";
  return "鼻音从鼻腔轻轻收住，不额外加元音。";
}

function commonMistakeFor(item: KanaSeed) {
  if (item.romaji === "n") return "不要在后面自动加 a、e 或 u，保持独立鼻音。";
  if (item.soundType === "浊音") return "不要读得太重，也不要把浊音读回对应清音。";
  if (item.soundType === "半浊音") return "不要读成ば行的浊音，p 的爆破要轻。";
  return "不要套入中文声调，也不要把一拍假名拖成长音。";
}

export const kanaRows = rowSeeds.map(({ name, items }) => ({
  name,
  items: items.map((item): KanaItem => ({
    ...item,
    row: name,
    ...buildPronunciationFields(item),
  })),
}));

export const allKana = kanaRows.flatMap((row) => row.items);
