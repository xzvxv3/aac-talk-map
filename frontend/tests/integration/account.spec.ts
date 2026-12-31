import { test, expect } from "@playwright/test";
import { bundled } from "../../src/cards";

// Isolate client error handling without creating persistent accounts.
test.beforeEach(async ({ page }) => {
  await page.route("/api/v1/catalog", (route) =>
    route.fulfill({ json: bundled }),
  );
  await page.route("/api/v1/session", (route) =>
    route.fulfill({
      json: {
        csrf: "test-token",
        user: {
          username: "tester",
          admin: false,
          preferences: {
            largeCards: false,
            largeText: true,
            favorites: ["water"],
          },
          sentences: [
            { id: 1, cards: ["water", "missing"] },
            { id: 2, cards: ["water", "water", "please"] },
          ],
        },
      },
    }),
  );
});

test("저장한 문장의 순서를 유지하고 숨긴 카드가 있으면 일부만 불러오지 않는다", async ({
  page,
}) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("즐겨찾기").click();
  await expect(button("숨긴 그림이 있어 불러올 수 없어요")).toBeDisabled();
  await button("물 · 물 · 주세요").click();
  await expect(page.locator(".tray span")).toHaveText(["물", "물", "주세요"]);
  await expect(button("저장됨")).toBeDisabled();
  await button("내 계정").click();
  await expect(button("카드 관리")).toHaveCount(0);
  await button("닫기").click();
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 740 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("계정 저장 실패 시 이전 설정을 복구하고 기기 데이터에 쓰지 않는다", async ({
  page,
}) => {
  await page.route("/api/v1/me/preferences", async (route) => {
    expect(route.request().headers()["x-csrf-token"]).toBe("test-token");
    expect(route.request().postDataJSON().favorites).toEqual([
      "water",
      "water-please",
    ]);
    await route.fulfill({ status: 503 });
  });
  await page.goto("/");
  const star = page.getByRole("button", { name: "물 주세요 즐겨찾기" });
  await star.click();
  await expect(page.getByRole("alert")).toContainText("저장하지 못했어요");
  await expect(star).toHaveAttribute("aria-pressed", "false");
  expect(
    await page.evaluate(() => localStorage.getItem("talk-map:preferences:v1")),
  ).toBeNull();
});
