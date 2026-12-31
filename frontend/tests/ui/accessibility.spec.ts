import { test, expect } from "@playwright/test";

test("고대비와 추가 확대 설정 유지, 좁은 화면에서도 문장 전달 가능", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  for (const n of ["화면 설정", "그림 크게", "그림 더 크게", "고대비", "닫기"])
    await button(n).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/contrast/);
  await expect(page.locator("html")).toHaveClass(/extra/);
  await page.setViewportSize({ width: 320, height: 640 });
  await button("도와주세요").click();
  await button("문장 수정").click();
  await page.getByLabel("전달할 문장").fill("가".repeat(240));
  await button("적용하기").click();
  for (const size of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    for (const name of ["문장 수정", "읽어주기", "크게 보여주기"]) {
      const box = await button(name).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
  }
  await button("크게 보여주기").click();
  await expect(page.locator(".large-message")).toHaveText("가".repeat(240));
  expect(
    await page
      .locator("dialog")
      .evaluate((d) => d.scrollWidth <= d.clientWidth),
  ).toBeTruthy();
});
test("데스크톱 스크롤 중 문장 영역이 장소 메뉴를 가리지 않는다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto("/");
  await page.getByRole("button", { name: "네", exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.querySelector("nav")!.getBoundingClientRect().top -
          document.querySelector(".sticky")!.getBoundingClientRect().bottom,
      ),
    )
    .toBeGreaterThanOrEqual(0);
});
