import { test, expect } from "@playwright/test";

test("예시 지도를 열고 검색한 장소를 선택해도 기존 표현은 유지된다", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await button("도와주세요").click();
  await button("지도에서 찾기").click();
  await expect(page.getByText("예시 지도", { exact: true })).toBeVisible();
  await expect(button("내 주변")).toHaveCount(0);
  const query = page.getByRole("searchbox");
  await query.fill("없는 장소");
  await query.press("Enter");
  await expect(page.getByText(/검색 결과가 없어요/)).toBeVisible();
  await query.fill("카페");
  await button("검색").click();
  await expect(page.locator(".place-row")).toHaveCount(1);
  await page.locator(".place-row").click();
  await expect(button("식당·카페")).toHaveAttribute("aria-pressed", "true");
  await button("물").click();
  await button("병원·약국").click();
  await expect(page.locator(".place-context")).toContainText("병원·약국");
  await button("장소 선택 해제").click();
  await expect(page.locator(".tray span")).toHaveText(["도와주세요", "물"]);
  await expect(button("기본 표현")).toHaveAttribute("aria-pressed", "true");
});

test("예시 핀과 미분류 장소의 직접 선택, 작은 화면 가로 넘침 확인", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  for (const width of [320, 390, 768, 1360]) {
    await page.setViewportSize({ width, height: 750 });
    await button("지도에서 찾기").click();
    await expect(button("지도에서 솔빛공원 선택")).toBeVisible();
    expect(
      await page.evaluate(() =>
        [document.documentElement, document.querySelector("dialog")!].every(
          (e) => e.scrollWidth <= e.clientWidth,
        ),
      ),
    ).toBe(true);
    await button("지도에서 솔빛공원 선택").click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "공공기관" })
      .click();
    await expect(button("공공기관")).toHaveAttribute("aria-pressed", "true");
  }
  await button("지도에서 찾기").click();
  await button("지도에서 푸른역 선택").click();
  await expect(button("대중교통")).toHaveAttribute("aria-pressed", "true");
  await expect(button("버스")).toBeVisible();
});
