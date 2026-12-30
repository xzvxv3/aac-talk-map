import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { catalog, common, categories, expressions } from "../src/cards.ts";
import { parsePreferences, toggleFavorite } from "../src/preferences.ts";

test("모든 카드의 ID는 고유하며 로컬 그림과 문구가 있다", () => {
  assert.equal(new Set(catalog.map((c) => c.id)).size, catalog.length);
  for (const card of catalog) {
    assert.ok(card.label.trim());
    assert.ok(
      existsSync(new URL("../public/cards/" + card.image, import.meta.url)),
      card.image,
    );
  }
});
test("공통 표현은 모든 장소에서 한 번씩만 제공한다", () => {
  assert.deepEqual(
    common.map((c) => c.label),
    ["네", "아니요", "도와주세요", "그만해 주세요"],
  );
  for (const { id } of categories) {
    const cards = [...common, ...expressions(id, [])];
    assert.equal(cards.length, new Set(cards.map((c) => c.label)).size);
  }
});
test("같은 물컵 그림의 서로 다른 표현도 독립적으로 저장한다", () => {
  const both = toggleFavorite(["water"], "water-please");
  assert.deepEqual(
    expressions("favorites", both).map((c) => c.label),
    ["물", "물 주세요"],
  );
  assert.deepEqual(toggleFavorite(both, "water"), ["water-please"]);
});
test("잘못된 설정 및 중복되거나 삭제된 즐겨찾기를 무시한다", () => {
  assert.deepEqual(parsePreferences("{"), parsePreferences(null));
  assert.deepEqual(
    parsePreferences(
      JSON.stringify({
        largeText: true,
        largeCards: 3,
        favorites: ["water", "yes", "gone", false, "water"],
      }),
    ),
    { largeText: true, largeCards: false, favorites: ["water"] },
  );
});
