import { expect, test } from "@playwright/test";
import { getDb } from "@/lib/db/pool";

const listeningLoopItemId = "listening-introduction-exchange";

async function resetListeningLoopFixture() {
  const pool = await getDb();

  // 这个场景会持久化训练断点；测试前仅清理对应材料，保证本地重复执行仍从初学开始。
  await pool.execute(
    `DELETE FROM listening_loop_event_keys
     WHERE userId = 'local-user' AND knowledgeItemId = ?`,
    [listeningLoopItemId],
  );
  await pool.execute(
    `DELETE FROM listening_loop_stage_completions
     WHERE userId = 'local-user' AND knowledgeItemId = ?`,
    [listeningLoopItemId],
  );
  await pool.execute(
    `DELETE FROM listening_progress
     WHERE userId = 'local-user' AND knowledgeItemId = ?`,
    [listeningLoopItemId],
  );
}

test("dashboard shows daily tasks and route", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Nihongo Path")).toBeVisible();
  await expect(page.getByText("开始今日学习")).toBeVisible();
  await expect(page.getByText("通往 N1")).toBeVisible();
  await expect(page.getByRole("link", { name: "五十音" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /真实媒体与综合概括/ }),
  ).toBeVisible();
});

test("today flow shows executable kana foundation tasks", async ({ page }) => {
  await page.goto("/today");
  await expect(page.getByText("按步骤完成今天这一轮。")).toBeVisible();
  await expect(page.getByText("认读训练")).toBeVisible();
  await expect(page.getByText("听音辨假名")).toBeVisible();
  await expect(page.getByText("平片互认")).toBeVisible();
  await page.getByRole("button", { name: "继续" }).click();
  await expect(page.getByRole("link", { name: "开始这个任务" })).toBeVisible();
});

test("kana practice is usable", async ({ page }) => {
  await page.goto("/kana");
  await expect(page.getByText("这个假名怎么读？")).toBeVisible();
  await page.getByRole("button", { name: "a", exact: true }).click();
  await expect(page.getByText(/答对了。|还差一点。/)).toBeVisible();
});

test("wrong kana answers appear in review", async ({ page }) => {
  await page.goto("/kana");
  await page.getByRole("button", { name: "e", exact: true }).click();
  await expect(page.getByText("还差一点。正确答案是：a。")).toBeVisible();
  await page.goto("/review");
  await expect(page.getByText("认读不稳")).toBeVisible();
  const recognitionRow = page.getByRole("article").filter({ hasText: "认读" });
  await expect(recognitionRow.getByText("kana-a")).toBeVisible();
  await expect(recognitionRow.getByText("认读")).toBeVisible();
});

test("kana page supports recognition listening and kana pair modes", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() {},
        getVoices: () => [{ lang: "ja-JP", name: "Mock Japanese" }],
        speak(utterance: SpeechSynthesisUtterance) {
          utterance.onstart?.(new Event("start") as SpeechSynthesisEvent);
          utterance.onend?.(new Event("end") as SpeechSynthesisEvent);
        },
      },
    });
  });

  await page.goto("/kana");
  await page.getByRole("button", { name: "认读" }).click();
  await expect(page.getByText("这个假名怎么读？")).toBeVisible();
  await page.getByRole("button", { name: "a", exact: true }).click();
  await expect(page.getByText(/答对了。|还差一点。/)).toBeVisible();

  await page.getByRole("button", { name: "听音" }).click();
  await expect(page.getByText("这个读音是哪一个假名？")).toBeVisible();
  await expect(page.getByRole("button", { name: /播放标准音/ })).toBeVisible();

  await page.getByRole("button", { name: "平片互认" }).click();
  await expect(page.getByText("这个平假名对应哪个片假名？")).toBeVisible();
  await page.getByRole("button", { name: "ア", exact: true }).click();
  await expect(page.getByText(/答对了。|还差一点。/)).toBeVisible();
});

test("mobile dashboard keeps primary action visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByText("开始今日学习")).toBeVisible();
});

test("guided listening loop restores the current intensive sentence", async ({ page }) => {
  await resetListeningLoopFixture();
  await page.goto("/listening");
  await expect(page.getByRole("heading", { name: /从盲听到跟读/ })).toBeVisible();
  await page.getByRole("button", { name: "N5" }).click();
  await page.getByRole("link", { name: /はじめまして/ }).first().click();
  await expect(page.getByRole("heading", { name: "先完整听一遍" })).toBeVisible();
  await page.getByRole("button", { name: "开始八阶训练" }).click();
  await page.getByRole("button", { name: /^合适/ }).click();
  await page.getByRole("button", { name: "进入逐句精听" }).click();
  await expect(page.getByRole("heading", { name: "逐句精听" })).toBeVisible();

  await page.getByRole("button", { name: "第 2 句" }).click();
  const selectedSentence = await page.locator('p[lang="ja"]').textContent();
  expect(selectedSentence).toBeTruthy();

  await page.reload();
  await expect(page.getByRole("heading", { name: "逐句精听" })).toBeVisible();
  await expect(page.locator('p[lang="ja"]')).toHaveText(selectedSentence!);
});

test("mobile listening workspace has no horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/listening/listening-introduction-exchange");
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
  await expect(
    page.getByRole("button", { name: /开始八阶训练|标准播放/ }),
  ).toBeVisible();
});

test("output lab supports filtering and the three-step workspace", async ({ page }) => {
  await page.goto("/output");
  await expect(page.getByRole("heading", { name: /把看懂和听懂/ })).toBeVisible();
  await page.getByRole("button", { name: "N5" }).click();
  await page.getByRole("link", { name: /复述|造句|短写作/ }).first().click();
  await expect(page.getByRole("heading", { name: "组织输出" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "对照修正" })).toBeVisible();
  await expect(page.getByRole("button", { name: "提交输出" })).toBeDisabled();
  await page.getByRole("button", { name: "查看参考" }).click();
  await expect(page.getByText("参考表达")).toBeVisible();
});

test("mobile output workspace has no horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/output/output-greetings-self-introduction-retell");
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(widths.content).toBeLessThanOrEqual(widths.viewport);
  await expect(page.getByRole("button", { name: "查看参考" })).toBeVisible();
});

test("desktop pronunciation coach saves weak pronunciation", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chrome", "pronunciation coach first version is desktop-only");

  await page.addInitScript(() => {
    class MockMediaRecorder extends EventTarget {
      state: RecordingState = "inactive";
      ondataavailable: ((this: MediaRecorder, ev: BlobEvent) => unknown) | null = null;
      onstop: ((this: MediaRecorder, ev: Event) => unknown) | null = null;

      start() {
        this.state = "recording";
      }

      stop() {
        this.state = "inactive";
        this.ondataavailable?.call(this as unknown as MediaRecorder, new BlobEvent("dataavailable", { data: new Blob(["mock-audio"], { type: "audio/webm" }) }));
        this.onstop?.call(this as unknown as MediaRecorder, new Event("stop"));
      }
    }

    class MockSpeechSynthesisUtterance extends EventTarget {
      text: string;
      lang = "";
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      onstart: ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => unknown) | null = null;
      onend: ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => unknown) | null = null;
      onerror: ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisErrorEvent) => unknown) | null = null;

      constructor(text: string) {
        super();
        this.text = text;
      }
    }

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => ({
          getTracks: () => [{ stop() {} }],
        } as unknown as MediaStream),
      },
    });

    Object.defineProperty(window, "MediaRecorder", {
      configurable: true,
      value: MockMediaRecorder as unknown as typeof MediaRecorder,
    });

    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: MockSpeechSynthesisUtterance as unknown as typeof SpeechSynthesisUtterance,
    });

    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        cancel() {},
        getVoices: () => [{ lang: "ja-JP", name: "Mock Japanese" }],
        speak(utterance: SpeechSynthesisUtterance) {
          utterance.onstart?.(new Event("start") as SpeechSynthesisEvent);
          utterance.onend?.(new Event("end") as SpeechSynthesisEvent);
        },
      },
    });
  });

  await page.goto("/kana");
  await page.getByRole("button", { name: "发音", exact: true }).click();
  await expect(page.getByText("发音提示")).toBeVisible();
  await page.getByRole("button", { name: /播放标准音/ }).click();
  await page.getByRole("button", { name: "开始录音" }).click();
  await expect(page.getByRole("button", { name: "停止录音" })).toBeVisible();
  await page.getByRole("button", { name: "停止录音" }).click();
  await expect(page.getByText("回放我的读音")).toBeVisible();
  await page.getByRole("button", { name: "还不稳" }).click();
  await expect(page.getByText("已保存：还不稳，稍后复习。")).toBeVisible();

  await page.goto("/review");
  const pronunciationRow = page.getByRole("article").filter({ hasText: "发音不稳" });
  await expect(pronunciationRow.getByText("kana-a")).toBeVisible();
  await expect(pronunciationRow.getByText("发音不稳")).toBeVisible();
});
