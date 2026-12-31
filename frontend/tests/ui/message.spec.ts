import { test, expect } from "@playwright/test";
test("문장 수정, 취소, 전달, 그림 변경과 되돌리기", async ({ page }) => {
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/");
  for (const name of ["식당·카페", "물", "주세요", "문장 수정"])
    await click(name);
  const field = page.getByLabel("전달할 문장");
  await expect(field).toHaveValue("물 주세요");
  await field.fill("  ");
  await expect(page.getByRole("button", { name: "적용하기" })).toBeDisabled();
  await field.fill("따뜻한 물 한 잔 주세요");
  await click("적용하기");
  await click("문장 수정");
  await click("그림 문구로 되돌리기");
  await expect(field).toHaveValue("물 주세요");
  await click("닫기");
  await click("크게 보여주기");
  await expect(page.locator(".large-message")).toHaveText(
    "따뜻한 물 한 잔 주세요",
  );
  await click("돌아가기");
  await click("네");
  await expect(page.locator("#message")).toHaveText("물 주세요 네");
  await click("되돌리기");
  await expect(page.locator("#message")).toHaveText("따뜻한 물 한 잔 주세요");
  await page.reload();
  await expect(page.locator("#message")).not.toContainText("따뜻한");
});
