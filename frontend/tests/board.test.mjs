import test from "node:test";
import assert from "node:assert/strict";
import { categories } from "../src/cards.ts";
import { move } from "../src/board.ts";
const [a, b] = categories[2].cards;
test("그림을 옮겨도 원본과 중복 선택 유지", () => {
  const input = [a, b, a];
  assert.deepEqual(move(input, 1, -1), [b, a, a]);
  assert.deepEqual(move(input, 1, 1), [a, a, b]);
  assert.deepEqual(input, [a, b, a]);
});
test("경계를 넘으면 순서 유지", () => {
  assert.deepEqual(move([a, b], 0, -1), [a, b]);
  assert.deepEqual(move([a, b], 1, 1), [a, b]);
});
