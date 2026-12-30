import type { Category } from "../cards.ts";

export type PlaceType = Exclude<Category, "basic" | "favorites">;
export type Place = {
  id: string;
  name: string;
  address: string;
  type?: PlaceType;
  lat?: number;
  lng?: number;
  left?: number;
  top?: number;
  distance?: number;
};

export const typeCodes = {
  health: ["HP8", "PM9"],
  food: ["FD6", "CE7"],
  travel: ["SW8"],
  office: ["PO3"],
} as const;

export function classify(
  code: string,
  category: string,
): PlaceType | undefined {
  for (const type of Object.keys(typeCodes) as PlaceType[]) {
    if (typeCodes[type].some((c) => c === code)) return type;
  }
  // Match category metadata, not ambiguous store names near a station or hospital.
  if (/병원|약국|의원|보건소|의료기관/.test(category)) return "health";
  if (/음식점|식당|카페|제과|커피/.test(category)) return "food";
  if (
    /버스정류장|버스정류소|버스터미널|기차역|철도역|지하철|전철역|택시승강장|여객터미널/.test(
      category,
    )
  )
    return "travel";
  if (
    /공공기관|관공서|주민센터|행정복지센터|우체국|구청|시청사|경찰서/.test(
      category,
    )
  )
    return "office";
  return undefined;
}

export function distanceText(meters?: number) {
  if (meters === undefined) return "";
  return meters < 1000
    ? Math.round(meters) + "m"
    : (meters / 1000).toFixed(1) + "km";
}
