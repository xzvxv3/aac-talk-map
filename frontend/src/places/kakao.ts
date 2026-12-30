/// <reference types="kakao.maps.d.ts" />
import { classify, type Place, typeCodes } from "./places.ts";

const sdkUrl = "https://dapi.kakao.com/v2/maps/sdk.js";
let loading: Promise<void> | undefined;

export function loadSdk(key: string) {
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = undefined;
      reject(new Error("지도 로드 실패"));
    };
    const timer = setTimeout(fail, 10000);
    script.async = true;
    script.src =
      sdkUrl +
      "?" +
      new URLSearchParams({
        appkey: key,
        autoload: "false",
        libraries: "services",
      });
    script.onerror = fail;
    script.onload = () => {
      try {
        kakao.maps.load(() => {
          if (!kakao.maps.services?.Places) {
            fail();
            return;
          }
          clearTimeout(timer);
          resolve();
        });
      } catch {
        fail();
      }
    };
    document.head.appendChild(script);
  });
  return loading;
}

type Result = kakao.maps.services.PlacesSearchResultItem;
type LivePlace = Place & { lat: number; lng: number };
export function fromKakao(row: Result): LivePlace | undefined {
  const lat = Number(row.y),
    lng = Number(row.x);
  if (
    !row.id ||
    !row.place_name ||
    !row.y ||
    !row.x ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    return;
  const code = row.category_group_code;
  const distance = Number(row.distance);
  return {
    id: row.id,
    name: row.place_name,
    address: row.road_address_name || row.address_name,
    type: classify(
      Array.isArray(code) ? code[0] : (code ?? ""),
      row.category_name || "",
    ),
    lat,
    lng,
    distance:
      row.distance !== "" && Number.isFinite(distance) && distance >= 0
        ? distance
        : undefined,
  };
}

type Code = (typeof typeCodes)[keyof typeof typeCodes][number];
function query(
  places: kakao.maps.services.Places,
  keyword: string,
  center?: kakao.maps.LatLng,
  code?: Code,
) {
  return new Promise<LivePlace[]>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("검색 시간 초과")), 8000);
    const done = (rows: Result[], status: kakao.maps.services.Status) => {
      clearTimeout(timeout);
      if (status === kakao.maps.services.Status.ZERO_RESULT) return resolve([]);
      if (status !== kakao.maps.services.Status.OK)
        return reject(new Error("검색 실패"));
      resolve(rows.map(fromKakao).filter((p) => p !== undefined));
    };
    const options = center
      ? {
          location: center,
          radius: 1500,
          sort: kakao.maps.services.SortBy.DISTANCE,
          size: 4,
        }
      : { size: 12 };
    if (code) places.categorySearch(code, done, options);
    else places.keywordSearch(keyword, done, options);
  });
}

export async function searchPlaces(
  keyword: string,
  center?: kakao.maps.LatLng,
) {
  const places = new kakao.maps.services.Places();
  if (keyword) return { results: await query(places, keyword), partial: false };
  if (!center) throw new Error("지도 중심이 없습니다.");
  const tasks = Object.values(typeCodes)
    .flat()
    .map((code) => query(places, "", center, code));
  tasks.push(query(places, "버스정류장", center));
  const responses = await Promise.allSettled(tasks);
  const successful = responses.filter((r) => r.status === "fulfilled");
  if (!successful.length) throw new Error("검색 실패");
  const unique = new Map(
    successful.flatMap((r) => r.value).map((p) => [p.id, p]),
  );
  return {
    results: [...unique.values()].sort(
      (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity),
    ),
    partial: successful.length !== tasks.length,
  };
}

export function createMap(
  container: HTMLDivElement,
  onPick: (place: Place) => void,
) {
  const maps = kakao.maps;
  const map = new maps.Map(container, {
    center: new maps.LatLng(37.56655, 126.978),
    level: 4,
  });
  let overlays: kakao.maps.CustomOverlay[] = [];
  const reset = () => {
    overlays.forEach((pin) => pin.setMap(null));
    overlays = [];
  };
  const resize = new ResizeObserver(() => map.relayout());
  resize.observe(container);
  function draw(places: LivePlace[], origin?: kakao.maps.LatLng) {
    reset();
    const bounds = new maps.LatLngBounds();
    if (origin) {
      bounds.extend(origin);
      const mark = document.createElement("div");
      mark.className = "origin-dot";
      mark.title = "검색 중심";
      overlays.push(
        new maps.CustomOverlay({ map, position: origin, content: mark }),
      );
    }
    places.forEach((place, i) => {
      const position = new maps.LatLng(place.lat, place.lng);
      bounds.extend(position);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "map-pin " + (place.type ?? "other");
      const number = document.createElement("b");
      number.textContent = String(i + 1);
      button.append(number);
      button.setAttribute("aria-label", "지도에서 " + place.name + " 선택");
      button.onclick = () => onPick(place);
      overlays.push(
        new maps.CustomOverlay({
          map,
          position,
          content: button,
          clickable: true,
        }),
      );
    });
    if (places.length === 1 && !origin) {
      map.setLevel(4);
      map.setCenter(new maps.LatLng(places[0].lat, places[0].lng));
    } else if (places.length) map.setBounds(bounds, 35, 35, 35, 35);
    else if (origin) map.setCenter(origin);
  }
  return {
    center: () => map.getCenter(),
    draw,
    dispose() {
      reset();
      resize.disconnect();
      container.replaceChildren();
    },
  };
}
