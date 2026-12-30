import type { Place } from "./places.ts";

// Positions are percentages of the illustrative map, never GPS coordinates.
export const examples = [
  {
    id: "clinic",
    name: "늘봄의원",
    address: "도담동 새봄로 12",
    type: "health",
    left: 20,
    top: 24,
  },
  {
    id: "cafe",
    name: "햇살카페",
    address: "도담동 새봄로 25",
    type: "food",
    left: 54,
    top: 34,
  },
  {
    id: "station",
    name: "푸른역",
    address: "도담동 푸른길 7",
    type: "travel",
    left: 81,
    top: 20,
  },
  {
    id: "office",
    name: "도담동 주민센터",
    address: "도담동 중앙로 10",
    type: "office",
    left: 25,
    top: 50,
  },
  {
    id: "pharmacy",
    name: "나무약국",
    address: "도담동 푸른길 32",
    type: "health",
    left: 77,
    top: 56,
  },
  {
    id: "restaurant",
    name: "한끼식당",
    address: "도담동 솔빛길 5",
    type: "food",
    left: 56,
    top: 64,
  },
  {
    id: "park",
    name: "솔빛공원",
    address: "도담동 솔빛길 1",
    left: 15,
    top: 82,
  },
] satisfies Place[];

export function searchExamples(keyword: string) {
  const normalized = (s: string) => s.replaceAll(/\s/g, "").toLowerCase();
  return examples.filter((p) =>
    normalized(p.name + " " + p.address).includes(normalized(keyword)),
  );
}
