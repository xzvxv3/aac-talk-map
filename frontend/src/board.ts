import type { Card } from "./cards";
export function move(cards: Card[], index: number, delta: 1 | -1) {
  const to = index + delta;
  if (!cards[index] || !cards[to]) return cards;
  const next = cards.slice();
  next.splice(to, 0, ...next.splice(index, 1));
  return next;
}
