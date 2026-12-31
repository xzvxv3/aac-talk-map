import { test, expect } from "@playwright/test";
test("오프라인 재실행 시 공개 그림만 캐시하고 그림판을 사용할 수 있다", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const paths = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map(
            (r) => new URL(r.url).pathname,
          ),
        ),
      )
    ).flat(),
  );
  expect(paths).toContain("/index.html");
  expect(paths.some((p) => p.startsWith("/api/"))).toBe(false);
  expect(paths).toContain("/icon-512.png");
  await context.setOffline(true);
  const offline = await context.newPage();
  await page.close();
  await offline.goto("/");
  await expect(offline.locator("main")).toHaveAttribute(
    "data-catalog",
    "fallback",
  );
  for (const name of [
    "기본 표현",
    "병원·약국",
    "대중교통",
    "공공기관",
    "식당·카페",
  ]) {
    await offline.getByRole("button", { name, exact: true }).click();
    await expect
      .poll(() =>
        offline.evaluate(() =>
          [...document.images].every((i) => i.naturalWidth > 0),
        ),
      )
      .toBeTruthy();
  }
  for (const name of ["물", "주세요", "크게 보여주기"])
    await offline.getByRole("button", { name, exact: true }).click();
  await expect(offline.locator(".display span")).toHaveText(["물", "주세요"]);
  await expect(offline.getByRole("button", { name: "내 계정" })).toHaveCount(0);
});
