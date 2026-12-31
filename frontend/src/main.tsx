import { useSpeech, SpeakButton, SpeechOptions } from "./Speech";
import { MessageEditor } from "./MessageEditor";
import { PencilLine } from "lucide-react";
import { Offline } from "./Offline";
import { useRef, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  CircleHelp,
  UserRound,
  CircleUserRound,
  Bookmark,
  MapPinned,
  MapPin,
  Settings,
  Hand,
  Undo2,
  Trash2,
  Maximize,
  LayoutGrid,
  Hospital,
  Utensils,
  BusFront,
  Landmark,
  X,
  ChevronRight,
  Star,
  ArrowLeft,
  Image,
  Type,
  Check,
} from "lucide-react";
import "@fontsource-variable/noto-sans-kr";
import "./style.css";
import {
  bundled,
  type BoardData,
  expressions,
  type Category,
  type Card,
} from "./cards";
import { loadCatalog } from "./catalogApi";
import { move } from "./board";
import {
  parsePreferences,
  storageKey,
  toggleFavorite,
  type Preferences,
} from "./preferences";
import { PlaceFinder, demoMode } from "./places/PlaceFinder";
import { Picture, Tile, Editor, Presentation } from "./Pictures";

import { readSession, useAccount, type Session } from "./account";
import { AccountPanel, Sentences } from "./AccountPanel";
import { AdminPanel } from "./AdminPanel";
import "./account.css";
import { useDisplay, DisplayOptions, useComposerOffset } from "./Accessibility";

const icons = {
  basic: LayoutGrid,
  health: Hospital,
  food: Utensils,
  travel: BusFront,
  office: Landmark,
  favorites: Star,
};

type Panel =
  | "문장 수정"
  | "내 계정"
  | "카드 관리"
  | "지도에서 찾기"
  | "사용 방법"
  | "화면 설정"
  | "그림 편집"
  | "크게 보여주기";
function loadPreferences(data: BoardData) {
  try {
    return parsePreferences(localStorage.getItem(storageKey), data);
  } catch {
    return parsePreferences(null);
  }
}

function App({
  data: initial,
  session = null,
  source,
}: {
  data: BoardData;
  session?: Session | null;
  source: "bundled" | "server" | "fallback";
}) {
  const [data, setData] = useState(initial);
  const account = useAccount(session);
  const { user } = account;
  const { common, categories } = data;
  const menu = [...categories, { id: "favorites", name: "즐겨찾기" }] as const;
  const [category, setCategory] = useState<Category>("basic");
  const [placeName, setPlaceName] = useState("");
  const [history, setHistory] = useState<{ cards: Card[]; custom: string }[]>([
    { cards: [], custom: "" },
  ]);
  const { cards, custom } = history.at(-1)!;
  const original = cards.map((c) => c.label).join(" ");
  const message = custom || original;
  const [panel, setPanel] = useState<Panel | null>(null);
  const speech = useSpeech(message, panel);
  const [guest, setPrefs] = useState(() => loadPreferences(data));
  const prefs = account.preferences ?? guest;
  const display = useDisplay(prefs.largeCards);
  const composer = useRef<HTMLDivElement>(null);
  useComposerOffset(composer);
  const [temporary, setTemporary] = useState(false);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const change = (next: Card[], custom = "") =>
    setHistory([...history.slice(-40), { cards: next, custom }]);
  const list = expressions(category, prefs.favorites, data);
  const saved = account.sentences.some(
    (s) =>
      (s.text || "") === custom &&
      s.cards.length === cards.length &&
      s.cards.every((id, i) => cards[i].id === id),
  );
  const presenting = panel === "크게 보여주기";
  const save = (next: Preferences) => {
    if (user) {
      const valid = expressions("favorites", next.favorites, data);
      return account.savePreferences({
        ...next,
        favorites: valid.map((card) => card.id),
      });
    }
    setPrefs(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  };
  useEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);
  useEffect(() => {
    const area = tray.current;
    if (!area) return;
    if (panel === "그림 편집") {
      const item = area.children[index] as HTMLElement;
      if (item)
        area.scrollLeft =
          item.offsetLeft - (area.clientWidth - item.offsetWidth) / 2;
    } else if (!panel) area.scrollLeft = area.scrollWidth;
  }, [cards, index]);
  const tile = (card: Card, fixed = false) => {
    const favorite = prefs.favorites.includes(card.id);
    return (
      <Tile
        key={card.id}
        card={card}
        count={cards.filter((c) => c.id === card.id).length}
        add={() => {
          change([...cards, card]);
          setNotice(card.label + " 추가, 총 " + (cards.length + 1) + "장");
        }}
        favorite={favorite}
        toggle={
          fixed
            ? undefined
            : () => {
                save({
                  ...prefs,
                  favorites: toggleFavorite(prefs.favorites, card.id),
                });
                setNotice(
                  card.label + (favorite ? " 즐겨찾기 해제" : " 즐겨찾기 추가"),
                );
              }
        }
      />
    );
  };
  return (
    <>
      <header>
        <div className={"bar" + (source === "server" ? " connected" : "")}>
          <div className="logo">
            <svg width="42" height="44" viewBox="0 0 44 46" aria-hidden="true">
              <path
                fill="#00877b"
                d="M22 44C17 39 2 30 2 21a20 20 0 1 1 40 0c0 10-14 18-20 23"
              />
              <g
                stroke="white"
                strokeWidth="3.4"
                strokeLinecap="round"
                fill="none"
              >
                <path d="M15 16v2m14-2v2M15 25q7 8 14 0" />
              </g>
            </svg>
            <span>Talk Map</span>
          </div>
          <h1>바로 표현하기</h1>
          <button
            className="find-place"
            onClick={() => setPanel("지도에서 찾기")}
          >
            <MapPinned />
            지도에서 찾기
          </button>
          <button onClick={() => setPanel("사용 방법")}>
            <CircleHelp /> <span>사용 방법</span>
          </button>
          <button onClick={() => setPanel("화면 설정")}>
            <Settings /> <span>화면 설정</span>
          </button>
          {source === "server" && (
            <button
              className={user ? "signed" : ""}
              onClick={() => setPanel("내 계정")}
            >
              {user ? <CircleUserRound /> : <UserRound />}
              <span>{user ? "내 계정" : "로그인"}</span>
            </button>
          )}
        </div>
      </header>
      <main
        data-catalog={source}
        className={[
          prefs.largeCards ? "large" : "",
          prefs.largeText ? "big" : "",
        ].join(" ")}
      >
        <div className="sticky" ref={composer}>
          <section className="composer" aria-label="선택한 그림">
            <div className="tray" ref={tray}>
              {!cards.length ? (
                <div className="empty">
                  <Hand />
                  아래에서 그림을 골라 주세요
                </div>
              ) : (
                cards.map((card, i) => (
                  <button
                    key={i}
                    aria-label={card.label + " 편집, " + (i + 1) + "번째"}
                    onClick={() => {
                      setIndex(i);
                      setPanel("그림 편집");
                    }}
                  >
                    <small>{i + 1}</small>
                    <Picture card={card} />
                  </button>
                ))
              )}
            </div>
            <div className={user ? "actions member-actions" : "actions"}>
              <div>
                <button
                  ref={undo}
                  disabled={history.length === 1}
                  onClick={() => {
                    setHistory(history.slice(0, -1));
                    setNotice(
                      "되돌리기, 총 " + history.at(-2)!.cards.length + "장",
                    );
                  }}
                >
                  <Undo2 />
                  되돌리기
                </button>
                <button
                  disabled={!cards.length}
                  onClick={() => {
                    change([]);
                    setNotice("전체 삭제됨. 되돌리기로 복구할 수 있어요.");
                  }}
                >
                  <Trash2 />
                  전체 지우기
                </button>
                {user && (
                  <button
                    className={saved ? "saved" : ""}
                    disabled={
                      !cards.length ||
                      saved ||
                      account.busy ||
                      cards.length > 40
                    }
                    onClick={() => account.saveSentence(cards, custom)}
                  >
                    <Bookmark fill={saved ? "currentColor" : "none"} />
                    {saved ? "저장됨" : "문장 저장"}
                  </button>
                )}
              </div>
              <button
                className="primary"
                disabled={!cards.length}
                onClick={() => setPanel("크게 보여주기")}
              >
                <Maximize />
                크게 보여주기
              </button>
            </div>
          </section>
          <div className="message-bar">
            <button
              className={"phrase" + (custom ? " custom" : "")}
              disabled={!cards.length}
              aria-label="문장 수정"
              aria-describedby="message"
              onClick={() => setPanel("문장 수정")}
            >
              <PencilLine size={20} />
              <span id="message">
                {message || "그림을 담으면 문장이 보여요"}
              </span>
              <strong>문장 수정</strong>
            </button>
            <SpeakButton speech={speech} disabled={!cards.length} />
          </div>
          {!panel && speech.error && (
            <p className="speech-error" role="alert">
              {speech.error}
            </p>
          )}
        </div>
        <span role="status" className="sr">
          {notice}
        </span>
        {source === "fallback" && (
          <p role="status">
            서버에 연결하지 못해 기기에 포함된 그림을 사용하고 있어요.
          </p>
        )}
        {source === "server" && !session && (
          <p role="alert">
            계정에 연결하지 못해 비회원으로 사용 중이에요. 설정과 즐겨찾기는 이
            기기에 저장돼요.
          </p>
        )}
        {user && cards.length > 40 && (
          <p role="status">문장은 한 번에 그림 40장까지 저장할 수 있어요.</p>
        )}
        {account.error && !panel && <p role="alert">{account.error}</p>}
        {temporary && (
          <p role="alert">
            기기 저장을 사용할 수 없어 설정과 즐겨찾기는 이 화면에서만 유지돼요.
          </p>
        )}
        {placeName && (
          <div className="place-context">
            <MapPin size={21} />
            <strong>
              {demoMode ? "예시 · " : ""}
              {placeName}
            </strong>
            <span>{menu.find((m) => m.id === category)?.name}</span>
            <button
              aria-label="장소 선택 해제"
              onClick={() => {
                setPlaceName("");
                setCategory("basic");
              }}
            >
              <X size={20} />
            </button>
          </div>
        )}
        <div className="board">
          <nav aria-label="장소별 표현">
            {menu.map(({ id, name }) => {
              const Icon = icons[id];
              return (
                <button
                  key={id}
                  data-place={id}
                  aria-pressed={category === id}
                  onClick={() => {
                    setCategory(id);
                    if (id === "favorites" || id === "basic") setPlaceName("");
                    window.scrollTo(0, 0);
                  }}
                >
                  <Icon />
                  <span>{name}</span>
                  <ChevronRight size={18} />
                </button>
              );
            })}
          </nav>
          <div>
            <div
              className="grid common"
              role="group"
              aria-label="항상 쓰는 표현"
            >
              {common.map((c) => tile(c, true))}
            </div>
            {category === "favorites" && user && (
              <Sentences
                data={data}
                sentences={account.sentences}
                busy={account.busy}
                remove={account.remove}
                restore={(items, text) => {
                  change(items, text);
                  setNotice("저장한 문장을 불러왔어요.");
                  window.scrollTo(0, 0);
                }}
              />
            )}
            <div
              className="grid library"
              role="group"
              aria-label={menu.find((m) => m.id === category)?.name}
            >
              {list.map((c) => tile(c))}
            </div>
            {!list.length && (
              <div className="blank">
                <Star />
                <h2>자주 쓰는 그림을 모아 보세요</h2>
                <p>
                  그림의 별을 누르면 {user ? "내 계정" : "이 기기"}에 저장돼요.
                </p>
                <button onClick={() => setCategory("basic")}>
                  기본 표현으로 가기
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
      <dialog
        ref={dialog}
        aria-label={panel ?? undefined}
        className={
          presenting ? "show" : panel === "지도에서 찾기" ? "map-dialog" : ""
        }
        onClose={() => {
          if (panel === "그림 편집") {
            // Restore keyboard focus to the moved card, or a nearby action after deletion.
            const buttons = tray.current?.querySelectorAll("button");
            const target =
              buttons?.[Math.min(index, cards.length - 1)] ?? undo.current;
            target?.focus();
          }
          setPanel(null);
        }}
      >
        <div className="heading">
          {presenting ? (
            <>
              <button onClick={() => dialog.current?.close()}>
                <ArrowLeft />
                돌아가기
              </button>
              <SpeakButton speech={speech} />
            </>
          ) : (
            <>
              <h2>{panel}</h2>
              <button aria-label="닫기" onClick={() => dialog.current?.close()}>
                <X />
              </button>
            </>
          )}
        </div>
        {presenting && speech.error && (
          <p className="speech-error" role="alert">
            {speech.error}
          </p>
        )}
        {panel === "내 계정" && (
          <AccountPanel
            session={session}
            admin={() => setPanel("카드 관리")}
            favorites={() => {
              setPlaceName("");
              setCategory("favorites");
              dialog.current?.close();
              window.scrollTo(0, 0);
            }}
          />
        )}
        {panel === "카드 관리" && session?.user?.admin && (
          <AdminPanel
            csrf={session.csrf}
            data={data}
            refresh={async () => {
              const result = await loadCatalog();
              if (result.source !== "server")
                throw new Error(
                  "저장은 완료됐어요. 새로고침해서 그림판을 확인해 주세요.",
                );
              setData(result.data);
              // Preserve complete drafts when unrelated cards are edited.
              const byId = new Map(
                [
                  ...result.data.common,
                  ...result.data.categories.flatMap((group) => group.cards),
                ].map((card) => [card.id, card]),
              );
              setHistory((previous) =>
                previous.map((row) =>
                  row.cards.every((c) => byId.has(c.id))
                    ? { ...row, cards: row.cards.map((c) => byId.get(c.id)!) }
                    : { cards: [], custom: "" },
                ),
              );
            }}
          />
        )}
        {panel === "지도에서 찾기" && (
          <PlaceFinder
            labels={
              Object.fromEntries(
                categories.map((c) => [c.id, c.name]),
              ) as Record<Exclude<Category, "basic" | "favorites">, string>
            }
            select={(p, type) => {
              setPlaceName(p.name);
              setCategory(type);
              setNotice(
                p.name + " 그림판을 열었어요. 유형은 메뉴에서 바꿀 수 있어요.",
              );
              dialog.current?.close();
              window.scrollTo(0, 0);
            }}
          />
        )}
        {panel === "사용 방법" && (
          <ol>
            <li>
              바로 그림을 고르거나 ‘지도에서 찾기’로 장소를 선택하세요. 분류가
              다르면 그림판의 장소 메뉴에서 바꿀 수 있어요.
            </li>
            <li>
              그림을 누르면 위에 차례로 담겨요. 담은 그림이 많으면 옆으로 밀어
              보세요.
            </li>
            <li>
              담은 그림을 누르면 옮기거나 지울 수 있어요. 잘못 지웠다면
              ‘되돌리기’를 누르세요.
            </li>
            <li>
              필요하면 ‘문장 수정’에서 원하는 문구를 입력하고 적용하세요. ‘크게
              보여주기’를 누르면 수정한 문장이나 고른 그림을 보여 줄 수 있어요.
            </li>
            <li>
              그림의 별을 누르면 {user ? "내 계정" : "이 브라우저"}에 즐겨찾기가
              저장돼요. 별을 다시 누르면 해제돼요. 공통 표현 네 개는 모든
              장소에서 맨 앞에 나와요.
            </li>
            <li>
              ‘읽어주기’를 누르면 한국어 음성이 재생돼요. ‘정지’로 멈추고 화면
              설정에서 속도와 반복 횟수를 조절하세요.
            </li>
            {source === "server" && (
              <li>
                로그인하고 ‘문장 저장’을 누르면 즐겨찾기에서 같은 순서로 다시
                담을 수 있어요.
              </li>
            )}
          </ol>
        )}
        {panel === "화면 설정" && (
          <>
            {(
              [
                { id: "largeCards", name: "그림 크게", Icon: Image },
                { id: "largeText", name: "카드 글자 크게", Icon: Type },
              ] as const
            ).map(({ id, name, Icon }) => (
              <button
                key={id}
                className="option"
                aria-label={name}
                aria-pressed={prefs[id]}
                onClick={() => save({ ...prefs, [id]: !prefs[id] })}
              >
                <Icon />
                {name}
                <span>
                  {prefs[id] ? (
                    <>
                      <Check />
                      켜짐
                    </>
                  ) : (
                    "꺼짐"
                  )}
                </span>
              </button>
            ))}
            <DisplayOptions display={display} />
            <SpeechOptions speech={speech} />
            <p>
              그림 목록 ·{" "}
              {source === "server" ? "서버에서 불러옴" : "기본 내장 그림"}
            </p>
            <p>
              {user
                ? "기본 그림·글자 크기와 즐겨찾기는 내 계정에 저장돼요. 문장은 직접 저장한 경우에만 다시 볼 수 있어요."
                : temporary
                  ? "이 화면에서만 유지돼요."
                  : "화면 설정과 즐겨찾기는 이 브라우저에 저장돼요. 담은 그림은 새로고침하면 지워져요."}
            </p>
          </>
        )}
        {import.meta.env.PROD && (
          <div hidden={panel !== "화면 설정"}>
            <Offline />
            <p>
              홈 화면에 추가하려면 브라우저 메뉴에서 앱 설치를 선택하세요.
              iPhone은 Safari 공유 메뉴에서 홈 화면에 추가를 선택하세요.
            </p>
          </div>
        )}
        {panel === "화면 설정" && account.error && (
          <p role="alert">{account.error}</p>
        )}
        {panel === "문장 수정" && (
          <MessageEditor
            text={message}
            original={original}
            apply={(next) => {
              if (next !== custom) change(cards, next);
              dialog.current?.close();
            }}
          />
        )}
        {presenting &&
          (custom ? (
            <p className="large-message">{custom}</p>
          ) : (
            <Presentation cards={cards} />
          ))}
        {panel === "그림 편집" && cards[index] && (
          <Editor
            cards={cards}
            index={index}
            shift={(d) => {
              change(move(cards, index, d));
              setIndex(index + d);
            }}
            remove={() => {
              change(cards.filter((_, i) => i !== index));
              setNotice(cards[index].label + " 삭제됨");
              dialog.current?.close();
            }}
          />
        )}
      </dialog>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
if (import.meta.env.PROD || import.meta.env.MODE === "api") {
  root.render(
    <main>
      <p role="status">그림을 불러오고 있어요…</p>
    </main>,
  );
  Promise.all([loadCatalog(), readSession()]).then(([result, session]) =>
    root.render(
      <App {...result} session={result.source === "server" ? session : null} />,
    ),
  );
} else {
  root.render(<App data={bundled} source="bundled" />);
}
