import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BusFront,
  ChevronRight,
  Crosshair,
  Hospital,
  Landmark,
  MapPin,
  Search,
  Utensils,
} from "lucide-react";
import { examples, searchExamples } from "./demo";
import { distanceText, type Place, type PlaceType } from "./places";
import { createMap, loadSdk, searchPlaces } from "./kakao";
import "./places.css";

const kinds = {
  health: Hospital,
  food: Utensils,
  travel: BusFront,
  office: Landmark,
};
const key = import.meta.env.VITE_KAKAO_MAP_KEY?.trim();
export const demoMode = !key;

type Props = {
  labels: Record<PlaceType, string>;
  select: (place: Place, type: PlaceType) => void;
};
export function PlaceFinder({ labels, select }: Props) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"loading" | "live" | "failed" | "demo">(
    demoMode ? "demo" : "loading",
  );
  const [places, setPlaces] = useState<Place[]>(demoMode ? examples : []);
  const [title, setTitle] = useState(
    demoMode ? "예시 장소" : "카카오 지도를 불러오고 있어요",
  );
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState("");
  const [unknown, setUnknown] = useState<Place>();
  const [attempt, setAttempt] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<ReturnType<typeof createMap> | null>(null);
  const sequence = useRef(0);
  const typePicker = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);

  function pick(place: Place) {
    if (place.type) {
      select(place, place.type);
      return;
    }
    setUnknown(place);
  }
  useEffect(() => {
    if (unknown) typePicker.current?.focus();
  }, [unknown]);
  async function search(
    keyword: string,
    heading: string,
    center?: kakao.maps.LatLng,
  ) {
    const id = ++sequence.current;
    setBusy(true);
    setWarning("");
    setUnknown(undefined);
    setTitle(heading);
    setPlaces([]);
    try {
      map.current?.draw([], center);
      const response = await searchPlaces(keyword, center);
      if (id !== sequence.current) return;
      map.current?.draw(response.results, center);
      setPlaces(response.results);
      if (response.partial)
        setWarning(
          "일부 장소를 불러오지 못했어요. 장소 이름으로 검색해 보세요.",
        );
      if (results.current) results.current.scrollTop = 0;
    } catch {
      if (id === sequence.current)
        setWarning(
          "장소를 불러오지 못했어요. 다시 검색하거나 그림판에서 유형을 골라 주세요.",
        );
    } finally {
      if (id === sequence.current) setBusy(false);
    }
  }

  useEffect(() => {
    if (demoMode) return;
    let disposed = false;
    loadSdk(key)
      .then(() => {
        if (disposed || !container.current) return;
        map.current = createMap(container.current, pick);
        setMode("live");
        search("", "서울시청 주변", map.current.center());
      })
      .catch(() => {
        if (disposed) return;
        setMode("failed");
        setTitle("지도를 불러오지 못했어요");
      });
    return () => {
      disposed = true;
      sequence.current++;
      map.current?.dispose();
      map.current = null;
    };
  }, [attempt]);

  function locate() {
    const id = ++sequence.current;
    setUnknown(undefined);
    setWarning("");
    setBusy(true);
    setPlaces([]);
    setTitle("내 위치 확인 중");
    map.current?.draw([]);
    function fail() {
      if (sequence.current !== id) return;
      setBusy(false);
      setTitle("위치를 확인할 수 없어요");
      setWarning(
        "위치 권한과 기기 설정을 확인하거나 장소 이름으로 검색해 주세요.",
      );
    }
    try {
      if (!navigator.geolocation || !window.isSecureContext) {
        fail();
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (sequence.current !== id) return;
          setQuery("");
          search(
            "",
            "내 주변",
            new kakao.maps.LatLng(
              position.coords.latitude,
              position.coords.longitude,
            ),
          );
        },
        fail,
        { timeout: 8000, maximumAge: 60000 },
      );
    } catch {
      fail();
    }
  }

  function submit() {
    const term = query.trim();
    if (demoMode) {
      setPlaces(searchExamples(term));
      setTitle(term ? "예시 검색 결과" : "예시 장소");
      setUnknown(undefined);
      if (results.current) results.current.scrollTop = 0;
    } else if (map.current) {
      if (term) search(term, "검색 결과");
      else search("", "지도 중심 주변", map.current.center());
    }
  }
  return (
    <div className="finder">
      {demoMode && (
        <div className="example-note">
          <strong>예시 지도</strong>실제 위치와 다른 가상 장소예요.
        </div>
      )}
      {mode === "live" && (
        <div className="privacy">
          ‘내 주변’을 누르면 검색을 위해 위치를 카카오맵에 전달해요.
        </div>
      )}
      {mode === "failed" ? (
        <div className="map-error" role="alert">
          <MapPin />
          <h3>{title}</h3>
          <p>창을 닫고 그림판에서 장소 유형을 직접 고를 수 있어요.</p>
          <button
            onClick={() => {
              setMode("loading");
              setTitle("지도를 불러오고 있어요");
              setAttempt(attempt + 1);
            }}
          >
            다시 시도
          </button>
        </div>
      ) : (
        <>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="query">
              <input
                type="search"
                value={query}
                aria-label="장소 이름 또는 주소"
                placeholder={
                  demoMode
                    ? "예시 장소 검색 · 카페, 약국 등"
                    : "장소 이름이나 주소를 입력하세요"
                }
                maxLength={80}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button aria-label="검색" disabled={mode === "loading"}>
                <Search />
              </button>
            </div>
            {!demoMode && (
              <button type="button" disabled={mode !== "live"} onClick={locate}>
                <Crosshair />내 주변
              </button>
            )}
          </form>
          {unknown ? (
            <div className="type-picker" ref={typePicker} tabIndex={-1}>
              <button onClick={() => setUnknown(undefined)}>
                <ArrowLeft />
                검색 결과로
              </button>
              <h3>{unknown.name}</h3>
              <p>어떤 그림을 사용할까요?</p>
              <div>
                {(Object.keys(kinds) as PlaceType[]).map((type) => {
                  const Icon = kinds[type];
                  return (
                    <button
                      className={type}
                      key={type}
                      onClick={() => select(unknown, type)}
                    >
                      <Icon />
                      {labels[type]}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          <div className="map-layout" hidden={!!unknown}>
            <div className="canvas">
              {demoMode ? (
                <div
                  className="example-map"
                  role="group"
                  aria-label="가상 장소 지도"
                >
                  {places.map((p, i) => (
                    <button
                      key={p.id}
                      className={"map-pin " + (p.type ?? "other")}
                      style={{ left: p.left + "%", top: p.top + "%" }}
                      aria-label={"지도에서 " + p.name + " 선택"}
                      onClick={() => pick(p)}
                    >
                      <b>{i + 1}</b>
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div
                    className="live-map"
                    ref={container}
                    aria-label="카카오 지도"
                  />
                  {mode === "live" && (
                    <button
                      className="search-center"
                      onClick={() => {
                        setQuery("");
                        search("", "지도 중심 주변", map.current!.center());
                      }}
                    >
                      <Search size={17} />이 지역 재검색
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="result-panel">
              <h3 role="status">
                {title}{" "}
                {busy
                  ? "· 검색 중"
                  : mode !== "loading" && <span>{places.length}곳</span>}
              </h3>
              <div className="place-list" ref={results}>
                {warning && <p role="alert">{warning}</p>}
                {!places.length && !busy && mode !== "loading" && !warning && (
                  <p>검색 결과가 없어요. 다른 이름을 입력해 보세요.</p>
                )}
                {places.map((place, i) => {
                  const Icon = place.type ? kinds[place.type] : MapPin;
                  return (
                    <button
                      key={place.id}
                      className={"place-row " + (place.type ?? "other")}
                      onClick={() => pick(place)}
                    >
                      <b aria-hidden="true">{i + 1}</b>
                      <span>
                        <strong>{place.name}</strong>
                        <small>
                          <Icon size={15} />
                          {place.type ? labels[place.type] : "유형 직접 선택"}
                          {place.distance != null &&
                            " · " + distanceText(place.distance)}
                        </small>
                        <small>{place.address}</small>
                      </span>
                      <ChevronRight size={20} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
