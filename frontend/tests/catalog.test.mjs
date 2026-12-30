import { test } from "node:test";
import assert from "node:assert/strict";
import { bundled } from "../src/cards.ts";
import { validCatalog, loadCatalog } from "../src/catalogApi.ts";

test("유효한 목록만 받아들이고 공통 표현 누락, 중복 ID, 외부 이미지와 빈 문구를 거부한다", () => {
  assert.equal(validCatalog(bundled), true);
  for (const corrupt of [
    (data) => data.common.pop(),
    (data) => data.categories[0].cards.push(data.categories[0].cards[0]),
    (data) =>
      (data.categories[1].cards[0].image = "https://example.org/pic.png"),
    (data) => (data.categories[2].cards[0].label = "  "),
    (data) => (data.categories[3].id = "office"),
    (data) => (data.categories[4].cards = []),
  ]) {
    const data = structuredClone(bundled);
    corrupt(data);
    assert.equal(validCatalog(data), false);
  }
});
test("연결 실패나 손상된 JSON을 만나면 내장 표현으로 복구한다", async () => {
  for (const request of [
    async () => {
      throw new Error("offline");
    },
    async () => new Response("{"),
    async () => Response.json({ common: [], categories: [] }),
  ]) {
    assert.deepEqual(await loadCatalog(request), {
      data: bundled,
      source: "fallback",
    });
  }
});
test("느린 API는 취소하고 내장 표현으로 전환한다", async () => {
  const result = await loadCatalog(
    (_, { signal }) =>
      new Promise((_, reject) =>
        signal.addEventListener("abort", () => reject(signal.reason)),
      ),
  );
  assert.equal(result.source, "fallback");
});
