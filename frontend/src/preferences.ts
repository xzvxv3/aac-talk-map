import { bundled, type BoardData } from "./cards.ts";

export type Preferences = {
  largeCards: boolean;
  largeText: boolean;
  favorites: string[];
};
export const storageKey = "talk-map:preferences:v1";

export function parsePreferences(
  raw: string | null,
  data: BoardData = bundled,
): Preferences {
  let input;
  try {
    input = JSON.parse(raw ?? "{}");
  } catch {
    input = {};
  }
  const ids: unknown[] = Array.isArray(input?.favorites) ? input.favorites : [];
  const allowed = new Set(
    data.categories.flatMap((group) => group.cards.map((card) => card.id)),
  );
  return {
    largeCards: input?.largeCards === true,
    largeText: input?.largeText === true,
    favorites: [
      ...new Set(
        ids.filter(
          (id): id is string => typeof id === "string" && allowed.has(id),
        ),
      ),
    ],
  };
}

export function toggleFavorite(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}
