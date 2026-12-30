import { bundled, catalog, type BoardData, type Card } from "./cards.ts";

const images = new Set(catalog.map((c) => c.image));
const nonBlank = (value: unknown, max: number) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

// Reject incomplete boards and paths outside the set of packaged pictures.
// A card may be shared by places, but its meaning must be consistent.
export function validCatalog(value: unknown): value is BoardData {
  if (!value || typeof value !== "object") return false;
  const { common, categories } = value as Partial<BoardData>;
  if (
    !Array.isArray(common) ||
    common.length !== bundled.common.length ||
    !Array.isArray(categories) ||
    categories.length !== bundled.categories.length
  )
    return false;

  const seen = new Map<string, Card>();
  function checkCard(card: Card) {
    if (
      !card ||
      typeof card.id !== "string" ||
      !/^[a-z0-9-]{1,64}$/.test(card.id) ||
      !nonBlank(card.label, 80) ||
      !images.has(card.image)
    )
      return false;
    const other = seen.get(card.id);
    if (other) return other.label === card.label && other.image === card.image;
    seen.set(card.id, card);
    return true;
  }
  if (!common.every((c, i) => checkCard(c) && c.id === bundled.common[i].id))
    return false;
  const pinned = new Set(common.map((c) => c.id));
  const groups = new Set<string>();
  for (const group of categories) {
    if (
      !group ||
      groups.has(group.id) ||
      !bundled.categories.some((g) => g.id === group.id) ||
      !nonBlank(group.name, 40) ||
      !Array.isArray(group.cards) ||
      !group.cards.length
    )
      return false;
    groups.add(group.id);
    const ids = new Set(pinned);
    for (const card of group.cards) {
      if (!checkCard(card) || ids.has(card.id)) return false;
      ids.add(card.id);
    }
  }
  return true;
}

export async function loadCatalog(request: typeof fetch = fetch) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);
  try {
    const response = await request("/api/v1/catalog", {
      signal: controller.signal,
      cache: "no-store",
    });
    if (response.ok) {
      const data: unknown = await response.json();
      if (validCatalog(data)) return { data, source: "server" as const };
    }
  } catch {
    // A slow or unreachable service must not block communication.
  } finally {
    clearTimeout(timeout);
  }
  return { data: bundled, source: "fallback" as const };
}
