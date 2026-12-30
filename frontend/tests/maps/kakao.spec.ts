import { test, expect, type Page } from "@playwright/test";
const sdk = "https://dapi.kakao.com/v2/maps/sdk.js**";
const fixture = {
  path: "tests/maps/sdk-fixture.js",
  contentType: "application/javascript",
};

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

test("SDK 지연 로드, 명시적 위치 요청, 지도 중심 재검색, 핀 선택", async ({
  page,
  context,
}) => {
  await context.setGeolocation({ latitude: 35.1, longitude: 129 });
  await context.grantPermissions(["geolocation"]);
  let loads = 0;
  await page.route(sdk, (route) => {
    loads++;
    return route.fulfill(fixture);
  });
  await page.goto("/");
  await expect(button(page, "지도에서 찾기")).toBeVisible();
  expect(loads).toBe(0);
  await button(page, "지도에서 찾기").click();
  const rows = page.locator(".place-row");
  await expect(rows.first()).toContainText("테스트카페");
  await expect(rows.last()).toContainText("테스트의원");
  await button(page, "내 주변").click();
  await expect(rows.last()).toContainText("주변의원");
  await button(page, "이 지역 재검색").click();
  await expect(rows.last()).toContainText("주변의원");
  await button(page, "지도에서 주변의원 선택").click();
  await expect(button(page, "병원·약국")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "주변의원",
  );
  await button(page, "지도에서 찾기").click();
  await expect(rows).toHaveCount(2);
  expect(loads).toBe(1);
});

test("위치 권한 거부 뒤 키워드 검색과 늦은 응답 무시", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: (_: unknown, fail: () => void) => fail() },
    });
  });
  await page.route(sdk, (route) => route.fulfill(fixture));
  await page.goto("/");
  await button(page, "지도에서 찾기").click();
  await button(page, "내 주변").click();
  await expect(page.getByRole("alert")).toContainText("위치 권한");
  for (const text of ["검색오류", "느린검색", "테스트역"]) {
    await page.getByRole("searchbox").fill(text);
    await button(page, "검색").click();
    if (text === "검색오류")
      await expect(page.getByRole("alert")).toContainText(
        "장소를 불러오지 못했어요",
      );
  }
  await expect(page.locator(".place-row")).toContainText("테스트역");
  await page.evaluate(() => Reflect.get(window, "releaseLateResult")());
  await expect(page.locator(".place-row")).toContainText("테스트역");
  await page.locator(".place-row").click();
  await expect(button(page, "대중교통")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("SDK 오류 안내, 바로 표현하기 유지, 재시도 성공", async ({ page }) => {
  let failed = false;
  await page.route(sdk, (route) => {
    if (failed) return route.fulfill(fixture);
    failed = true;
    return route.abort();
  });
  await page.goto("/");
  await button(page, "그만해 주세요").click();
  await button(page, "지도에서 찾기").click();
  await expect(page.getByRole("alert")).toContainText(
    "지도를 불러오지 못했어요",
  );
  await button(page, "다시 시도").click();
  await expect(page.locator(".place-row")).toHaveCount(2);
  await button(page, "닫기").click();
  await expect(page.locator(".tray span")).toHaveText(["그만해 주세요"]);
});

test("위치 요청 중 닫은 뒤에는 늦게 도착한 위치로 검색하지 않는다", async ({
  page,
}) => {
  await page.route(sdk, (route) => route.fulfill(fixture));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (got: Function) =>
          Reflect.set(window, "reportPosition", got),
      },
    });
  });
  await page.goto("/");
  await button(page, "지도에서 찾기").click();
  await button(page, "내 주변").click();
  await button(page, "닫기").click();
  await expect(page.locator(".finder")).toHaveCount(0);
  const calls = await page.evaluate(() => {
    let count = 0;
    const places = Reflect.get(window, "kakao").maps.services.Places;
    places.prototype.categorySearch = () => {
      count++;
    };
    Reflect.get(
      window,
      "reportPosition",
    )({ coords: { latitude: 35.1, longitude: 129 } });
    return count;
  });
  expect(calls).toBe(0);
});
