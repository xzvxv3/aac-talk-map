import { test, expect, type Page } from "@playwright/test";
function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(button(page, "크게 보여주기")).toBeDisabled();
});
test("장소 변경, 중복 선택, 편집과 복구", async ({ page }) => {
  for (const name of [
    "식당·카페",
    "주세요",
    "물",
    "대중교통",
    "물 편집, 2번째",
    "앞으로",
    "닫기",
    "크게 보여주기",
  ])
    await button(page, name).click();
  await expect(page.locator(".display span")).toHaveText(["물", "주세요"]);
  await page.keyboard.press("Escape");
  for (const name of [
    "전체 지우기",
    "되돌리기",
    "물 편집, 1번째",
    "삭제",
    "아니요",
    "아니요",
  ])
    await button(page, name).click();
  await expect(page.locator(".tray span")).toHaveText([
    "주세요",
    "아니요",
    "아니요",
  ]);
  await button(page, "아니요 편집, 2번째").click();
  await button(page, "삭제").click();
  await expect(page.locator(".tray span")).toHaveText(["주세요", "아니요"]);
});
test("즐겨찾기와 설정만 저장하고 선택한 문장은 비운다", async ({ page }) => {
  for (const name of ["물 주세요 즐겨찾기", "화장실", "화면 설정"])
    await button(page, name).click();
  await page.getByRole("button", { name: /그림 크게/ }).click();
  await button(page, "닫기").click();
  await page.reload();
  await expect(button(page, "크게 보여주기")).toBeDisabled();
  await expect(page.locator("main")).toHaveClass(/large/);
  await button(page, "즐겨찾기").click();
  await expect(page.locator(".library .choose")).toHaveText(["물 주세요"]);
  await button(page, "물 주세요 즐겨찾기").click();
  await expect(page.locator(".blank")).toBeVisible();
});
test("기기 저장이 차단돼도 현재 화면에서 그림을 사용할 수 있다", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new Error("denied");
      },
    }),
  );
  await page.reload();
  await button(page, "물 주세요 즐겨찾기").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await button(page, "즐겨찾기").click();
  await button(page, "물 주세요").click();
  await button(page, "크게 보여주기").click();
  await expect(page.locator(".display img")).toBeVisible();
});
test("모든 장소의 그림 로딩과 공통 표현 위치", async ({ page }) => {
  for (const name of [
    "기본 표현",
    "병원·약국",
    "식당·카페",
    "대중교통",
    "공공기관",
    "즐겨찾기",
  ]) {
    await button(page, name).click();
    await expect(page.locator(".common .choose")).toHaveText([
      "네",
      "아니요",
      "도와주세요",
      "그만해 주세요",
    ]);
    await page.waitForFunction(() =>
      Array.from(document.images).every((img) => img.naturalWidth > 0),
    );
  }
});
test("좁은 화면, 태블릿, 가로 화면에서 확대 후 가로 넘침이 없다", async ({
  page,
}) => {
  await button(page, "화면 설정").click();
  for (const name of [/그림 크게/, /카드 글자 크게/])
    await page.getByRole("button", { name }).click();
  await button(page, "닫기").click();
  await button(page, "병원·약국").click();
  for (const [width, height] of [
    [320, 640],
    [768, 1024],
    [844, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await expect(button(page, "구급차 불러 주세요")).toBeEnabled();
  }
});
test("키보드로 이동 후 같은 카드에 초점을 돌려준다", async ({ page }) => {
  await button(page, "네").press("Enter");
  await button(page, "도와주세요").press("Space");
  await button(page, "도와주세요 편집, 2번째").press("Enter");
  await button(page, "앞으로").press("Enter");
  await page.keyboard.press("Escape");
  await expect(button(page, "도와주세요 편집, 1번째")).toBeFocused();
  await expect(button(page, "도와주세요")).toHaveAccessibleDescription(
    "1개 선택됨",
  );
});
