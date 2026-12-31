import { test, expect, type Page } from "@playwright/test";

// No real device voice or remote speech is needed for these tests.
async function mockVoice(page: Page) {
  await page.addInitScript(() => {
    const events: unknown[] = [];
    let current: SpeechSynthesisUtterance;
    class Speech extends EventTarget {
      getVoices() {
        return [
          {
            voiceURI: "en",
            lang: "en-US",
            name: "English",
            localService: true,
          },
          { voiceURI: "ko", lang: "ko-KR", name: "기본", localService: true },
          {
            voiceURI: "other",
            lang: "ko_KR",
            name: "다른 음성",
            localService: true,
          },
        ];
      }
      speak(u: SpeechSynthesisUtterance) {
        current = u;
        events.push([u.text, u.rate, u.voice?.voiceURI, u.lang]);
        u.onstart?.call(u, {} as SpeechSynthesisEvent);
      }
      cancel() {
        events.push("cancel");
      }
    }
    Object.defineProperty(window, "speechSynthesis", { value: new Speech() });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.assign(window, {
      events,
      finish: () => current.onend?.call(current, {} as SpeechSynthesisEvent),
      fail: () =>
        current.onerror?.call(current, {} as SpeechSynthesisErrorEvent),
    });
  });
}
const events = (p: Page) => p.evaluate(() => (window as any).events);
test("한국어 목소리와 속도, 수정 문장 반복 및 정지", async ({ page }) => {
  await mockVoice(page);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  await click("화면 설정");
  await page.getByLabel("목소리").selectOption("other");
  await page.getByLabel("속도").selectOption("0.85");
  await page.getByLabel("반복").selectOption("2");
  await click("닫기");
  await page.reload();
  await click("물 주세요");
  await click("문장 수정");
  await page.getByLabel("전달할 문장").fill("찬물 주세요");
  await click("적용하기");
  expect(await events(page)).toEqual([]);
  await click("읽어주기");
  const utterance = ["찬물 주세요", 0.85, "other", "ko-KR"];
  expect(await events(page)).toEqual([utterance]);
  await page.evaluate(() => (window as any).finish());
  expect(await events(page)).toEqual([utterance, utterance]);
  await page.evaluate(() => (window as any).finish());
  await click("읽어주기");
  await click("정지");
  await page.evaluate(() => (window as any).finish());
  expect(await events(page)).toEqual([
    utterance,
    utterance,
    utterance,
    "cancel",
  ]);
  await click("크게 보여주기");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "읽어주기" }).click();
  await page.evaluate(() => (window as any).fail());
  await expect(dialog.getByRole("alert")).toContainText("중단");
  await expect(dialog.getByText("찬물 주세요")).toBeVisible();
});
test("음성 API가 없어도 그림은 계속 표시된다", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "speechSynthesis", { value: undefined }),
  );
  await page.goto("/");
  for (const name of ["도와주세요", "읽어주기"])
    await page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("한국어 음성");
  await page.getByRole("button", { name: "크게 보여주기" }).click();
  await expect(page.locator(".display span")).toHaveText("도와주세요");
});
