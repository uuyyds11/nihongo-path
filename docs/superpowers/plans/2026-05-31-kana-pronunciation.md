# Kana Pronunciation Coach Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a desktop-first 五十音发音教练 to `/kana`, with browser speech playback, temporary recording/replay, self-rating persistence, and review-page visibility for pronunciation weak points.

**Architecture:** Keep the feature inside the existing `/kana` route. Extend kana content and learning types, add a focused pronunciation progress API backed by SQLite, then refactor the kana page into a client-side learning panel that coordinates the upgraded practice card and clickable kana grid.

**Tech Stack:** Next.js App Router, React 19 Client Components, Tailwind CSS v4 utilities, Node 24 `node:sqlite`, browser Web Speech API, browser MediaRecorder API, Vitest, Playwright desktop Chrome.

---

## Source Spec

Implement from:

- `docs/superpowers/specs/2026-05-31-kana-pronunciation-design.md`

## File Structure

Create:

- `lib/learning/pronunciation.ts`  
  Pure pronunciation-progress helpers. No database access.

- `app/api/practice/pronunciation/route.ts`  
  POST endpoint for saving `steady` / `needs_practice` self-ratings.

- `components/kana/kana-learning-panel.tsx`  
  Client coordinator for current kana selection, practice card, and grid click behavior.

- `components/kana/use-speech-synthesis.ts`  
  Client hook for standard pronunciation playback through Web Speech API.

- `components/kana/use-pronunciation-recorder.ts`  
  Client hook for temporary microphone recording and local replay URL handling.

- `tests/learning/pronunciation.test.ts`  
  Unit tests for pronunciation progress updates.

Modify:

- `lib/learning/types.ts`  
  Add pronunciation-related types and extend `KanaItem`.

- `lib/content/kana.ts`  
  Add explicit IDs, pronunciation teaching fields, and voiced / semi-voiced kana.

- `tests/content/kana.test.ts`  
  Verify base kana, voiced kana, semi-voiced kana, unique IDs, and pronunciation fields.

- `lib/db/schema.ts`  
  Add `pronunciation_progress` table.

- `lib/app-data.ts`  
  Load kana-page pronunciation records and merge pronunciation weak points into review data.

- `components/kana/kana-practice.tsx`  
  Upgrade from romaji-only card to pronunciation coach card while preserving romaji quiz behavior.

- `components/kana/kana-grid.tsx`  
  Make grid clickable and highlight the selected kana.

- `app/kana/page.tsx`  
  Render the new client learning panel with server-loaded initial data.

- `app/review/page.tsx`  
  Render both recognition and pronunciation weak points.

- `e2e/nihongo-path.spec.ts`  
  Keep existing coverage and add desktop-only pronunciation flow coverage.

Do not modify mobile-specific layout or add a mobile-only acceptance path.

## Implementation Tasks

### Task 1: Extend Kana Content And Types

**Files:**

- Modify: `lib/learning/types.ts`
- Modify: `lib/content/kana.ts`
- Modify: `tests/content/kana.test.ts`

- [ ] **Step 1: Write failing content tests**

Replace `tests/content/kana.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { allKana, kanaRows } from "@/lib/content/kana";

describe("kana content", () => {
  it("contains unique IDs for every kana item", () => {
    const ids = allKana.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps the original base kana IDs stable", () => {
    expect(allKana.some((item) => item.id === "kana-a" && item.hiragana === "あ")).toBe(true);
    expect(allKana.some((item) => item.id === "kana-n" && item.hiragana === "ん")).toBe(true);
  });

  it("contains the 46 base kana plus voiced and semi-voiced kana", () => {
    expect(allKana.length).toBe(71);
    expect(allKana.filter((item) => item.soundType === "清音")).toHaveLength(46);
    expect(allKana.filter((item) => item.soundType === "浊音")).toHaveLength(20);
    expect(allKana.filter((item) => item.soundType === "半浊音")).toHaveLength(5);
  });

  it("has pronunciation teaching fields for every item", () => {
    for (const item of allKana) {
      expect(item.pronunciationHint.length).toBeGreaterThan(4);
      expect(item.mouthShape.length).toBeGreaterThan(4);
      expect(item.commonMistake.length).toBeGreaterThan(4);
      expect(item.audioKey).toBe(item.id);
    }
  });

  it("groups kana by learning row", () => {
    expect(kanaRows.map((row) => row.name)).toEqual([
      "あ行",
      "か行",
      "さ行",
      "た行",
      "な行",
      "は行",
      "ま行",
      "や行",
      "ら行",
      "わ行",
      "が行",
      "ざ行",
      "だ行",
      "ば行",
      "ぱ行",
    ]);
  });
});
```

- [ ] **Step 2: Run the failing content tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/content/kana.test.ts
```

Expected: FAIL because `soundType`, pronunciation fields, and voiced rows do not exist yet.

- [ ] **Step 3: Extend learning types**

In `lib/learning/types.ts`, replace the `KanaItem` interface and add pronunciation types near the existing type aliases:

```ts
export type StageCode = "kana" | "n5" | "n4" | "n3" | "n2" | "n1";
export type TaskType = "review" | "learn" | "practice" | "quiz";
export type ProgressStatus = "new" | "learning" | "familiar" | "mastered";
export type KanaSoundType = "清音" | "浊音" | "半浊音";
export type PronunciationStatus = "steady" | "needs_practice";

export interface KanaItem {
  id: string;
  row: string;
  hiragana: string;
  katakana: string;
  romaji: string;
  hint: string;
  pronunciationHint: string;
  mouthShape: string;
  commonMistake: string;
  soundType: KanaSoundType;
  audioKey: string;
}
```

Add this interface after `ProgressRecord`:

```ts
export interface PronunciationProgressRecord {
  id: string;
  userId: string;
  itemId: string;
  status: PronunciationStatus;
  practiceCount: number;
  lastPracticedAt: string;
  lastSelfRating: PronunciationStatus;
}
```

- [ ] **Step 4: Replace kana content with explicit rows**

In `lib/content/kana.ts`, replace the current tuple shape with an explicit object shape. Preserve original base IDs such as `kana-a`, `kana-ka`, and `kana-n`. Use disambiguated IDs for duplicate romaji in voiced rows: `kana-ji-za`, `kana-ji-da`, `kana-zu-za`, and `kana-zu-da`.

Use this structure:

```ts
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
```

- [ ] **Step 5: Run content tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/content/kana.test.ts
```

Expected: PASS.

- [ ] **Step 6: Checkpoint**

Run:

```powershell
if (Test-Path .git) { git add lib/learning/types.ts lib/content/kana.ts tests/content/kana.test.ts; git commit -m "feat: extend kana pronunciation content" } else { "no git repo; checkpoint skipped" }
```

Expected in current workspace: `no git repo; checkpoint skipped`.

### Task 2: Add Pronunciation Progress Domain Logic And Database Schema

**Files:**

- Create: `lib/learning/pronunciation.ts`
- Create: `tests/learning/pronunciation.test.ts`
- Modify: `lib/db/schema.ts`

- [ ] **Step 1: Write failing pronunciation tests**

Create `tests/learning/pronunciation.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { applyPronunciationSelfRating, emptyPronunciationRecord } from "@/lib/learning/pronunciation";

describe("pronunciation progress", () => {
  it("creates an empty pronunciation record", () => {
    expect(emptyPronunciationRecord("local-user", "kana-a", "2026-05-31")).toEqual({
      id: "local-user-pronunciation-kana-a",
      userId: "local-user",
      itemId: "kana-a",
      status: "needs_practice",
      practiceCount: 0,
      lastPracticedAt: "2026-05-31",
      lastSelfRating: "needs_practice",
    });
  });

  it("marks a kana as steady and increments practice count", () => {
    const record = emptyPronunciationRecord("local-user", "kana-a", "2026-05-31");
    const next = applyPronunciationSelfRating(record, "steady", "2026-06-01");

    expect(next.status).toBe("steady");
    expect(next.lastSelfRating).toBe("steady");
    expect(next.practiceCount).toBe(1);
    expect(next.lastPracticedAt).toBe("2026-06-01");
  });

  it("marks a kana as needing practice and increments practice count", () => {
    const record = emptyPronunciationRecord("local-user", "kana-a", "2026-05-31");
    const next = applyPronunciationSelfRating(record, "needs_practice", "2026-06-01");

    expect(next.status).toBe("needs_practice");
    expect(next.lastSelfRating).toBe("needs_practice");
    expect(next.practiceCount).toBe(1);
    expect(next.lastPracticedAt).toBe("2026-06-01");
  });
});
```

- [ ] **Step 2: Run failing pronunciation tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/pronunciation.test.ts
```

Expected: FAIL because `lib/learning/pronunciation.ts` does not exist.

- [ ] **Step 3: Implement pronunciation domain helpers**

Create `lib/learning/pronunciation.ts`:

```ts
import type { PronunciationProgressRecord, PronunciationStatus } from "@/lib/learning/types";

export function emptyPronunciationRecord(userId: string, itemId: string, today: string): PronunciationProgressRecord {
  return {
    id: `${userId}-pronunciation-${itemId}`,
    userId,
    itemId,
    status: "needs_practice",
    practiceCount: 0,
    lastPracticedAt: today,
    lastSelfRating: "needs_practice",
  };
}

export function applyPronunciationSelfRating(
  record: PronunciationProgressRecord,
  rating: PronunciationStatus,
  today: string
): PronunciationProgressRecord {
  return {
    ...record,
    status: rating,
    practiceCount: record.practiceCount + 1,
    lastPracticedAt: today,
    lastSelfRating: rating,
  };
}
```

- [ ] **Step 4: Add database table**

In `lib/db/schema.ts`, append this table inside `schemaSql` after `progress_records`:

```sql

CREATE TABLE IF NOT EXISTS pronunciation_progress (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  itemId TEXT NOT NULL,
  status TEXT NOT NULL,
  practiceCount INTEGER NOT NULL,
  lastPracticedAt TEXT NOT NULL,
  lastSelfRating TEXT NOT NULL,
  UNIQUE(userId, itemId)
);
```

- [ ] **Step 5: Run pronunciation tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test -- tests/learning/pronunciation.test.ts
```

Expected: PASS.

- [ ] **Step 6: Run all unit tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: PASS.

- [ ] **Step 7: Checkpoint**

Run:

```powershell
if (Test-Path .git) { git add lib/learning/pronunciation.ts tests/learning/pronunciation.test.ts lib/db/schema.ts; git commit -m "feat: add pronunciation progress model" } else { "no git repo; checkpoint skipped" }
```

Expected in current workspace: `no git repo; checkpoint skipped`.

### Task 3: Add Pronunciation Progress API

**Files:**

- Create: `app/api/practice/pronunciation/route.ts`

- [ ] **Step 1: Create the POST route**

Create `app/api/practice/pronunciation/route.ts`:

```ts
import { NextResponse } from "next/server";
import { allKana } from "@/lib/content/kana";
import { getDb } from "@/lib/db/client";
import { applyPronunciationSelfRating, emptyPronunciationRecord } from "@/lib/learning/pronunciation";
import type { PronunciationProgressRecord, PronunciationStatus } from "@/lib/learning/types";

interface PronunciationPayload {
  itemId: string;
  rating: PronunciationStatus;
}

const localUserId = "local-user";

function isPronunciationStatus(value: unknown): value is PronunciationStatus {
  return value === "steady" || value === "needs_practice";
}

export async function POST(request: Request) {
  let payload: PronunciationPayload;
  try {
    payload = await request.json() as PronunciationPayload;
  } catch {
    return NextResponse.json({ error: "需要提交发音练习数据。" }, { status: 400 });
  }

  if (!payload.itemId || !isPronunciationStatus(payload.rating)) {
    return NextResponse.json({ error: "需要 itemId 和有效的自评结果。" }, { status: 400 });
  }

  if (!allKana.some((item) => item.id === payload.itemId)) {
    return NextResponse.json({ error: "未知的假名项目。" }, { status: 400 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM pronunciation_progress WHERE userId = ? AND itemId = ?")
    .get(localUserId, payload.itemId) as unknown as PronunciationProgressRecord | undefined;
  const next = applyPronunciationSelfRating(
    row ?? emptyPronunciationRecord(localUserId, payload.itemId, today),
    payload.rating,
    today
  );

  db.prepare(`
    INSERT INTO pronunciation_progress (id, userId, itemId, status, practiceCount, lastPracticedAt, lastSelfRating)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(userId, itemId) DO UPDATE SET
      status = excluded.status,
      practiceCount = excluded.practiceCount,
      lastPracticedAt = excluded.lastPracticedAt,
      lastSelfRating = excluded.lastSelfRating
  `).run(
    next.id,
    next.userId,
    next.itemId,
    next.status,
    next.practiceCount,
    next.lastPracticedAt,
    next.lastSelfRating
  );

  return NextResponse.json({ record: next });
}
```

- [ ] **Step 2: Build to type-check route**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run build
```

Expected: PASS. Node may print `ExperimentalWarning: SQLite is an experimental feature`; that warning is acceptable.

- [ ] **Step 3: Checkpoint**

Run:

```powershell
if (Test-Path .git) { git add app/api/practice/pronunciation/route.ts; git commit -m "feat: save pronunciation self ratings" } else { "no git repo; checkpoint skipped" }
```

Expected in current workspace: `no git repo; checkpoint skipped`.

### Task 4: Load Kana Page Data And Merge Pronunciation Weak Points Into Review

**Files:**

- Modify: `lib/app-data.ts`
- Modify: `app/review/page.tsx`
- Modify: `app/kana/page.tsx`

- [ ] **Step 1: Add review item view types and data loaders**

In `lib/app-data.ts`, update the import:

```ts
import type { LearningStage, ProgressRecord, PronunciationProgressRecord } from "@/lib/learning/types";
```

Add these types after `const localUserId = "local-user";`:

```ts
export interface ReviewViewItem {
  id: string;
  itemId: string;
  label: string;
  status: string;
  statusLabel: string;
  detail: string;
  kind: "recognition" | "pronunciation";
}
```

Add this function before `getReviewData`:

```ts
export function getKanaPageData() {
  const db = getDb();
  const pronunciationProgress = db
    .prepare("SELECT * FROM pronunciation_progress WHERE userId = ?")
    .all(localUserId) as unknown as PronunciationProgressRecord[];

  return {
    kanaRows,
    pronunciationProgress,
  };
}
```

Update the content import at the top:

```ts
import { allKana, kanaRows } from "@/lib/content/kana";
```

Replace `getReviewData` with:

```ts
export function getReviewData() {
  const db = getDb();
  const recognitionRows = db
    .prepare("SELECT * FROM progress_records WHERE userId = ? AND status != ? ORDER BY nextReviewAt ASC")
    .all(localUserId, "mastered") as unknown as ProgressRecord[];
  const pronunciationRows = db
    .prepare("SELECT * FROM pronunciation_progress WHERE userId = ? AND status = ? ORDER BY lastPracticedAt ASC")
    .all(localUserId, "needs_practice") as unknown as PronunciationProgressRecord[];

  const recognitionItems: ReviewViewItem[] = recognitionRows.map((item) => ({
    id: `recognition-${item.itemId}`,
    itemId: item.itemId,
    label: item.itemId,
    status: item.status,
    statusLabel: progressStatusLabel(item.status),
    detail: `认读：错 ${item.wrongCount} 次 / 对 ${item.correctCount} 次`,
    kind: "recognition",
  }));

  const pronunciationItems: ReviewViewItem[] = pronunciationRows.map((item) => ({
    id: `pronunciation-${item.itemId}`,
    itemId: item.itemId,
    label: item.itemId,
    status: item.status,
    statusLabel: "发音不稳",
    detail: `发音：已练 ${item.practiceCount} 次 / 最近 ${item.lastPracticedAt}`,
    kind: "pronunciation",
  }));

  return { items: [...recognitionItems, ...pronunciationItems] };
}

function progressStatusLabel(status: string) {
  switch (status) {
    case "new":
      return "新内容";
    case "learning":
      return "学习中";
    case "familiar":
      return "基本熟悉";
    case "mastered":
      return "已掌握";
    default:
      return status;
  }
}
```

- [ ] **Step 2: Update review page rendering**

In `app/review/page.tsx`, replace the list item markup with:

```tsx
{data.items.map((item) => (
  <article key={item.id} className="grid gap-2 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto]">
    <strong className="text-stone-950">{item.label}</strong>
    <span className="text-sm text-stone-600">{item.statusLabel}</span>
    <small className="text-sm tabular-nums text-stone-500">{item.detail}</small>
  </article>
))}
```

Remove the local `statusLabel` function from `app/review/page.tsx`; `lib/app-data.ts` now provides `statusLabel` text.

- [ ] **Step 3: Update kana page data loading**

In `app/kana/page.tsx`, replace imports:

```ts
import { AppShell } from "@/components/app-shell";
import { KanaLearningPanel } from "@/components/kana/kana-learning-panel";
import { getKanaPageData } from "@/lib/app-data";
```

Inside `KanaPage`, load data and render the new panel:

```tsx
export default function KanaPage() {
  const data = getKanaPageData();

  return (
    <AppShell>
      <main className="grid gap-5">
        <section>
          <p className="text-sm font-semibold text-red-800">五十音</p>
          <h1 className="mt-2 max-w-3xl text-balance text-4xl font-semibold leading-tight text-stone-950 sm:text-5xl">
            在路线变陡之前，先把基础打稳。
          </h1>
        </section>
        <KanaLearningPanel kanaRows={data.kanaRows} initialPronunciationProgress={data.pronunciationProgress} />
      </main>
    </AppShell>
  );
}
```

This will fail until Task 5 creates `KanaLearningPanel`.

- [ ] **Step 4: Run build and observe expected failure**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run build
```

Expected: FAIL with an error that `components/kana/kana-learning-panel` cannot be found.

Do not fix by restoring old imports; continue to Task 5.

### Task 5: Build Desktop Pronunciation Coach UI

**Files:**

- Create: `components/kana/kana-learning-panel.tsx`
- Create: `components/kana/use-speech-synthesis.ts`
- Create: `components/kana/use-pronunciation-recorder.ts`
- Modify: `components/kana/kana-practice.tsx`
- Modify: `components/kana/kana-grid.tsx`

- [ ] **Step 1: Create speech synthesis hook**

Create `components/kana/use-speech-synthesis.ts`:

```ts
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
```

- [ ] **Step 2: Create recording hook**

Create `components/kana/use-pronunciation-recorder.ts`:

```ts
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const maxRecordingMs = 8000;

export function usePronunciationRecorder() {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const clearRecording = useCallback(() => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    chunksRef.current = [];
  }, [audioUrl]);

  const stopRecording = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    clearRecording();

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("无法使用麦克风。你仍然可以播放标准音并手动跟读。");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setIsRecording(true);
      timeoutRef.current = setTimeout(stopRecording, maxRecordingMs);
    } catch {
      setError("无法使用麦克风。你仍然可以播放标准音并手动跟读。");
      setIsRecording(false);
    }
  }, [clearRecording, stopRecording]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  return { audioUrl, clearRecording, error, isRecording, startRecording, stopRecording };
}
```

- [ ] **Step 3: Create learning panel coordinator**

Create `components/kana/kana-learning-panel.tsx`:

```tsx
"use client";

import { useMemo, useState } from "react";
import { KanaGrid } from "@/components/kana/kana-grid";
import { KanaPractice } from "@/components/kana/kana-practice";
import type { KanaItem, PronunciationProgressRecord } from "@/lib/learning/types";

interface KanaLearningPanelProps {
  kanaRows: Array<{ name: string; items: KanaItem[] }>;
  initialPronunciationProgress: PronunciationProgressRecord[];
}

export function KanaLearningPanel({ kanaRows, initialPronunciationProgress }: KanaLearningPanelProps) {
  const allKana = useMemo(() => kanaRows.flatMap((row) => row.items), [kanaRows]);
  const [selectedId, setSelectedId] = useState(allKana[0]?.id ?? "kana-a");
  const [progressByItemId, setProgressByItemId] = useState(() => {
    return new Map(initialPronunciationProgress.map((record) => [record.itemId, record]));
  });
  const selectedIndex = Math.max(0, allKana.findIndex((item) => item.id === selectedId));
  const selectedKana = allKana[selectedIndex] ?? allKana[0];

  function selectNextKana() {
    const next = allKana[(selectedIndex + 1) % allKana.length];
    if (next) setSelectedId(next.id);
  }

  function updatePronunciationProgress(record: PronunciationProgressRecord) {
    setProgressByItemId((current) => {
      const next = new Map(current);
      next.set(record.itemId, record);
      return next;
    });
  }

  return (
    <>
      <KanaPractice
        allKana={allKana}
        current={selectedKana}
        currentIndex={selectedIndex}
        pronunciationProgress={progressByItemId.get(selectedKana.id) ?? null}
        onNext={selectNextKana}
        onPronunciationProgress={updatePronunciationProgress}
      />
      <KanaGrid kanaRows={kanaRows} selectedId={selectedKana.id} onSelect={setSelectedId} />
    </>
  );
}
```

- [ ] **Step 4: Upgrade KanaPractice**

Replace `components/kana/kana-practice.tsx` with:

```tsx
"use client";

import { Mic, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { usePronunciationRecorder } from "@/components/kana/use-pronunciation-recorder";
import { useSpeechSynthesis } from "@/components/kana/use-speech-synthesis";
import type { KanaItem, PronunciationProgressRecord, PronunciationStatus } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

interface KanaPracticeProps {
  allKana: KanaItem[];
  current: KanaItem;
  currentIndex: number;
  pronunciationProgress: PronunciationProgressRecord | null;
  onNext: () => void;
  onPronunciationProgress: (record: PronunciationProgressRecord) => void;
}

export function KanaPractice({
  allKana,
  current,
  currentIndex,
  pronunciationProgress,
  onNext,
  onPronunciationProgress,
}: KanaPracticeProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const speech = useSpeechSynthesis();
  const recorder = usePronunciationRecorder();
  const options = useMemo(() => {
    const rotated = [...allKana.slice(currentIndex + 1), ...allKana.slice(0, currentIndex + 1)];
    return [...new Set([...rotated.filter((item) => item.id !== current.id).slice(0, 3).map((item) => item.romaji), current.romaji])].sort();
  }, [allKana, current, currentIndex]);
  const answered = selected !== null;
  const isCorrect = selected === current.romaji;

  async function answer(option: string) {
    setSelected(option);
    await fetch("/api/practice/kana", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: current.id, isCorrect: option === current.romaji }),
    });
  }

  async function savePronunciation(rating: PronunciationStatus) {
    setSaveError(null);
    setSaveMessage(null);
    const response = await fetch("/api/practice/pronunciation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId: current.id, rating }),
    });
    const result = await response.json() as { record?: PronunciationProgressRecord; error?: string };
    if (!response.ok || !result.record) {
      setSaveError(result.error ?? "发音自评保存失败。");
      return;
    }
    onPronunciationProgress(result.record);
    setSaveMessage(rating === "steady" ? "已保存：我读稳了。" : "已保存：还不稳，稍后复习。");
  }

  return (
    <section className="grid gap-5 rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">练习 · {current.row}</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">这个假名怎么读？</h2>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
        <div className="grid gap-4">
          <div className="grid min-h-56 place-items-center rounded-lg border border-stone-200 bg-white p-6 text-stone-950">
            <div className="text-center">
              <strong className="block text-8xl font-semibold">{current.hiragana}</strong>
              <span className="mt-2 block text-4xl text-stone-700">{current.katakana}</span>
              <span className="mt-3 block text-base font-semibold text-stone-500">romaji: {current.romaji}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                className={cn(
                  "min-h-12 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
                  selected === option && "border-red-700 ring-1 ring-red-700"
                )}
                onClick={() => void answer(option)}
              >
                {option}
              </button>
            ))}
          </div>

          {answered ? (
            <p className={cn("text-pretty text-sm font-semibold", isCorrect ? "text-green-700" : "text-red-800")}>
              {isCorrect ? "答对了。" : `还差一点。正确答案是：${current.romaji}。`}
            </p>
          ) : (
            <p className="text-pretty text-sm text-stone-600">{current.hint}</p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => speech.speak(current)}
            >
              <Volume2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
              {speech.isSpeaking ? "播放中" : "播放标准音"}
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => recorder.isRecording ? recorder.stopRecording() : void recorder.startRecording()}
            >
              {recorder.isRecording ? <Square aria-hidden="true" className="size-4" strokeWidth={1.8} /> : <Mic aria-hidden="true" className="size-4" strokeWidth={1.8} />}
              {recorder.isRecording ? "停止录音" : "开始录音"}
            </button>
            {recorder.audioUrl ? (
              <audio className="min-h-11 max-w-72" controls src={recorder.audioUrl}>
                <track kind="captions" />
              </audio>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => void savePronunciation("steady")}
            >
              <Play aria-hidden="true" className="size-4" strokeWidth={1.8} />
              我读稳了
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-950 hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              onClick={() => void savePronunciation("needs_practice")}
            >
              <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.8} />
              还不稳
            </button>
          </div>

          <button
            type="button"
            className="inline-flex min-h-11 w-fit items-center rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            onClick={() => {
              setSelected(null);
              recorder.clearRecording();
              setSaveMessage(null);
              setSaveError(null);
              onNext();
            }}
          >
            下一个假名
          </button>
        </div>

        <aside className="grid content-start gap-4 rounded-lg border border-stone-200 bg-white p-4">
          <div>
            <p className="text-sm font-semibold text-red-800">发音提示</p>
            <h3 className="mt-2 text-balance text-2xl font-semibold text-stone-950">
              {current.hiragana} / {current.katakana} · {current.romaji}
            </h3>
          </div>
          <p className="text-pretty text-sm leading-6 text-stone-600">{current.pronunciationHint}</p>
          <p className="text-pretty text-sm leading-6 text-stone-600"><strong className="text-stone-950">口型：</strong>{current.mouthShape}</p>
          <p className="text-pretty text-sm leading-6 text-stone-600"><strong className="text-stone-950">常见错误：</strong>{current.commonMistake}</p>
          <p className="text-sm text-stone-500">声音类型：{current.soundType}</p>
          {pronunciationProgress?.status === "needs_practice" ? (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">上次发音还不稳，建议再跟读一次。</p>
          ) : null}
          {speech.message ? (
            <p className={cn("rounded-lg border p-3 text-sm", speech.message.tone === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-stone-200 bg-stone-50 text-stone-600")}>
              {speech.message.text}
            </p>
          ) : null}
          {recorder.error ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{recorder.error}</p> : null}
          {saveMessage ? <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{saveMessage}</p> : null}
          {saveError ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{saveError}</p> : null}
        </aside>
      </div>
    </section>
  );
}
```

- [ ] **Step 5: Make the kana grid clickable**

Replace `components/kana/kana-grid.tsx` with:

```tsx
"use client";

import type { KanaItem } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

interface KanaGridProps {
  kanaRows: Array<{ name: string; items: KanaItem[] }>;
  selectedId: string;
  onSelect: (itemId: string) => void;
}

export function KanaGrid({ kanaRows, selectedId, onSelect }: KanaGridProps) {
  return (
    <section className="rounded-lg border border-stone-300 bg-stone-50 p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-sm font-semibold text-red-800">五十音表</p>
        <h2 className="mt-2 text-balance text-2xl font-semibold text-stone-950">平假名和片假名并排记忆。</h2>
      </div>
      <div className="mt-5 grid gap-5">
        {kanaRows.map((row) => (
          <div key={row.name} className="grid gap-3 md:grid-cols-[80px_minmax(0,1fr)]">
            <h3 className="text-lg font-semibold text-stone-950">{row.name}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {row.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "min-h-28 rounded-lg border border-stone-200 bg-white p-3 text-center hover:border-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700",
                    selectedId === item.id && "border-red-700 ring-1 ring-red-700"
                  )}
                  onClick={() => onSelect(item.id)}
                >
                  <strong className="block text-4xl font-semibold text-stone-950">{item.hiragana}</strong>
                  <span className="mt-1 block text-2xl text-stone-700">{item.katakana}</span>
                  <small className="mt-2 block text-sm text-stone-500">{item.romaji}</small>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 6: Run build**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run build
```

Expected: PASS.

- [ ] **Step 7: Run unit tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: PASS.

- [ ] **Step 8: Checkpoint**

Run:

```powershell
if (Test-Path .git) { git add components/kana/kana-learning-panel.tsx components/kana/use-speech-synthesis.ts components/kana/use-pronunciation-recorder.ts components/kana/kana-practice.tsx components/kana/kana-grid.tsx app/kana/page.tsx lib/app-data.ts app/review/page.tsx; git commit -m "feat: add desktop kana pronunciation coach" } else { "no git repo; checkpoint skipped" }
```

Expected in current workspace: `no git repo; checkpoint skipped`.

### Task 6: Add Desktop E2E Coverage

**Files:**

- Modify: `e2e/nihongo-path.spec.ts`

- [ ] **Step 1: Add desktop-only pronunciation test**

Append this test to `e2e/nihongo-path.spec.ts`:

```ts
test("desktop pronunciation coach saves weak pronunciation", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chrome", "pronunciation coach first version is desktop-only");

  await page.addInitScript(() => {
    class MockMediaRecorder extends EventTarget {
      state = "inactive";

      start() {
        this.state = "recording";
      }

      stop() {
        this.state = "inactive";
        this.dispatchEvent(new BlobEvent("dataavailable", { data: new Blob(["mock-audio"], { type: "audio/webm" }) }));
        this.dispatchEvent(new Event("stop"));
      }
    }

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => ({
          getTracks: () => [{ stop() {} }],
        }),
      },
    });

    Object.defineProperty(window, "MediaRecorder", {
      configurable: true,
      value: MockMediaRecorder,
    });

    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: function SpeechSynthesisUtterance(text: string) {
        this.text = text;
        this.lang = "";
        this.rate = 1;
        this.pitch = 1;
      },
    });

    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() {},
        getVoices: () => [{ lang: "ja-JP", name: "Mock Japanese" }],
        speak(utterance: SpeechSynthesisUtterance) {
          utterance.onstart?.(new SpeechSynthesisEvent("start", { utterance }));
          utterance.onend?.(new SpeechSynthesisEvent("end", { utterance }));
        },
      },
    });
  });

  await page.goto("/kana");
  await expect(page.getByText("发音提示")).toBeVisible();
  await page.getByRole("button", { name: /播放标准音/ }).click();
  await page.getByRole("button", { name: "开始录音" }).click();
  await page.getByRole("button", { name: "停止录音" }).click();
  await expect(page.getByRole("button", { name: "还不稳" })).toBeVisible();
  await page.getByRole("button", { name: "还不稳" }).click();
  await expect(page.getByText("已保存：还不稳，稍后复习。")).toBeVisible();

  await page.goto("/review");
  await expect(page.getByText("kana-a")).toBeVisible();
  await expect(page.getByText("发音不稳")).toBeVisible();
});
```

If TypeScript complains about constructing `SpeechSynthesisEvent`, replace the two event calls with direct handler calls using plain `Event`:

```ts
utterance.onstart?.(new Event("start") as SpeechSynthesisEvent);
utterance.onend?.(new Event("end") as SpeechSynthesisEvent);
```

- [ ] **Step 2: Run desktop e2e**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run e2e -- --project=chrome
```

Expected: PASS.

- [ ] **Step 3: Run full e2e**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run e2e
```

Expected: PASS. The new pronunciation test should run only in `chrome` and skip in `mobile-chrome`.

- [ ] **Step 4: Checkpoint**

Run:

```powershell
if (Test-Path .git) { git add e2e/nihongo-path.spec.ts; git commit -m "test: cover desktop pronunciation coach" } else { "no git repo; checkpoint skipped" }
```

Expected in current workspace: `no git repo; checkpoint skipped`.

### Task 7: Final Build, Visual QA, And Server Restart

**Files:**

- No source changes unless visual QA reveals a concrete issue.

- [ ] **Step 1: Run full unit tests**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm test
```

Expected: PASS.

- [ ] **Step 2: Run production build**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run build
```

Expected: PASS. SQLite experimental warnings are acceptable.

- [ ] **Step 3: Run full e2e**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH; npm run e2e
```

Expected: PASS.

- [ ] **Step 4: Restart local production server**

Run:

```powershell
$existing = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($procId in $existing) { Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1
$out = Join-Path (Get-Location) 'prod-server-pronunciation.out.log'
$err = Join-Path (Get-Location) 'prod-server-pronunciation.err.log'
$cmd = '/c "set PATH=E:\env\nodejs;%PATH% && E:\env\nodejs\npm.cmd run start -- --hostname 127.0.0.1"'
Start-Process -FilePath cmd.exe -ArgumentList $cmd -WorkingDirectory (Get-Location) -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err -PassThru
```

Expected: command returns a process ID.

- [ ] **Step 5: Verify server is ready**

Run:

```powershell
for ($i=0; $i -lt 30; $i++) {
  try {
    $res = Invoke-WebRequest -Uri http://127.0.0.1:3000/kana -UseBasicParsing -TimeoutSec 2
    if ($res.StatusCode -eq 200) { "ready"; break }
  } catch {
    Start-Sleep -Seconds 1
  }
}
```

Expected: `ready`.

- [ ] **Step 6: Capture desktop screenshot**

Run:

```powershell
$env:PATH='E:\env\nodejs;' + $env:PATH
New-Item -ItemType Directory -Force -Path test-results\manual | Out-Null
@'
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto('http://127.0.0.1:3000/kana', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'test-results/manual/kana-pronunciation-desktop.png', fullPage: true });
  await browser.close();
})();
'@ | node -
```

Expected: `test-results/manual/kana-pronunciation-desktop.png` exists and shows the desktop pronunciation coach without cramped controls.

- [ ] **Step 7: Final checkpoint**

Run:

```powershell
if (Test-Path .git) { git status --short } else { "no git repo; final checkpoint is file list only"; rg --files -g '!node_modules' -g '!test-results' -g '!*.sqlite*' }
```

Expected in current workspace: `no git repo; final checkpoint is file list only`, followed by the project files.

## Self-Review

Spec coverage:

- Standard pronunciation playback is covered by Task 5 and Task 6.
- Temporary recording and replay are covered by Task 5 and Task 6.
- Self-rating persistence is covered by Task 2, Task 3, Task 4, and Task 6.
- Review-page visibility for `needs_practice` is covered by Task 4 and Task 6.
- Desktop-first layout is covered by Task 5 and Task 7.
- Voiced and semi-voiced kana are covered by Task 1.
- No long-term audio storage is enforced by Task 5 because only a browser object URL is created and revoked.

Placeholder scan:

- No placeholder markers or unspecified implementation steps remain.
- Every command uses the local `E:\env\nodejs` runtime.
- Git commit steps are adapted to the current non-git workspace.

Type consistency:

- `PronunciationStatus` uses only `"steady"` and `"needs_practice"` across types, API, UI, and tests.
- `PronunciationProgressRecord` uses `practiceCount`, `lastPracticedAt`, and `lastSelfRating` consistently.
- Kana item IDs stay stable for existing base kana and become explicit for voiced duplicates.
