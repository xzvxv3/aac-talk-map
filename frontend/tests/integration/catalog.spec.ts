import { test, expect } from "@playwright/test";
import { bundled } from "../../src/cards";

const endpoint = "/api/v1/catalog";
test("초기 MySQL 데이터와 내장 그림판이 일치하고 식당 카드를 표시한다", async ({
  page,
}) => {
  const response = page.waitForResponse((r) => r.url().endsWith(endpoint));
  await page.goto("/");
  expect(await (await response).json()).toEqual(bundled);
  await expect(page.locator("main")).toHaveAttribute("data-catalog", "server");
  for (const name of ["식당·카페", "물", "주세요", "크게 보여주기"])
    await page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator(".display span")).toHaveText(["물", "주세요"]);
});
test("서버의 새 표현을 표시하고 즐겨찾기에 저장한다", async ({ page }) => {
  const data = structuredClone(bundled);
  const group = data.categories.find((g) => g.id === "health")!;
  await page.route(endpoint, (r) =>
    r.fulfill({
      json: {
        ...data,
        categories: data.categories.map((g) =>
          g === group
            ? {
                ...g,
                cards: [
                  ...g.cards,
                  { id: "extra", label: "물 한 모금", image: "water.svg" },
                ],
              }
            : g,
        ),
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "병원·약국" }).click();
  await page.getByRole("button", { name: "물 한 모금 즐겨찾기" }).click();
  await page.reload();
  await page.getByRole("button", { name: "즐겨찾기", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "물 한 모금", exact: true }),
  ).toBeVisible();
});
test("API 오류에도 도움 요청을 크게 보여준다", async ({ page }) => {
  await page.route(endpoint, (r) => r.fulfill({ status: 503 }));
  await page.goto("/");
  await expect(page.locator("main")).toHaveAttribute(
    "data-catalog",
    "fallback",
  );
  await page.getByRole("button", { name: "도와주세요" }).click();
  await page.getByRole("button", { name: "크게 보여주기" }).click();
  await expect(page.locator(".display span")).toHaveText("도와주세요");
});
