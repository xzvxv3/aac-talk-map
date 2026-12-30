import { useRef, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  CircleHelp,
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
  ArrowLeft,
  ArrowRight,
  Check,
  MessageSquareText,
} from "lucide-react";
import "@fontsource-variable/noto-sans-kr";
import "./style.css";
import { groups, type Card } from "./cards";
import { move } from "./board";

const places = ["기본 표현", "병원·약국", "식당·카페", "대중교통", "공공기관"];
const icons = [LayoutGrid, Hospital, Utensils, BusFront, Landmark];
function Picture({ card }: { card: Card }) {
  return (
    <>
      <img
        src={"/cards/" + card.id + (card.id === "water" ? ".svg" : ".webp")}
        alt=""
      />
      <span>{card.label}</span>
    </>
  );
}
function App() {
  const [group, setGroup] = useState(0);
  const [history, setHistory] = useState<Card[][]>([[]]);
  const cards = history.at(-1)!;
  const [panel, setPanel] = useState("");
  const [large, setLarge] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const change = (next: Card[]) => setHistory([...history.slice(-40), next]);
  const list = group ? [...groups[0].slice(0, 4), ...groups[group]] : groups[0];
  useEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);
  useEffect(() => {
    if (tray.current) tray.current.scrollLeft = tray.current.scrollWidth;
  }, [cards]);
  return (
    <>
      <header>
        <div className="bar">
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
            Talk Map
          </div>
          <button onClick={() => setPanel("사용 방법")}>
            <CircleHelp /> <span>사용 방법</span>
          </button>
          <button onClick={() => setPanel("화면 설정")}>
            <Settings /> <span>설정</span>
          </button>
        </div>
      </header>
      <main className={large ? "large" : ""}>
        <h1>바로 표현하기</h1>
        <section aria-label="선택한 그림">
          <div className="tray" ref={tray} aria-live="polite">
            {!cards.length ? (
              <div className="empty">
                <Hand />
                아래에서 그림을 선택해 주세요
              </div>
            ) : (
              cards.map((card, i) => (
                <button
                  key={i}
                  aria-label={card.label + " 편집"}
                  onClick={() => {
                    setIndex(i);
                    setPanel("그림 편집");
                  }}
                >
                  <Picture card={card} />
                </button>
              ))
            )}
          </div>
          <div className="actions">
            <div>
              <button
                disabled={history.length === 1}
                onClick={() => setHistory(history.slice(0, -1))}
              >
                <Undo2 />
                되돌리기
              </button>
              <button disabled={!cards.length} onClick={() => change([])}>
                <Trash2 />
                전체 지우기
              </button>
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
        <nav aria-label="장소별 표현">
          {places.map((place, i) => {
            const Icon = icons[i];
            return (
              <button
                key={place}
                aria-pressed={group === i}
                onClick={() => setGroup(i)}
              >
                <Icon />
                {place}
              </button>
            );
          })}
        </nav>
        <div className="grid">
          {list.map((card, i) => {
            const count = cards.filter((c) => c.label === card.label).length;
            return (
              <button
                className="tile"
                key={card.label}
                data-color={i}
                onClick={() => change([...cards, card])}
              >
                <Picture card={card} />
                {count > 0 && (
                  <b aria-label={count + "개 선택됨"}>
                    {count === 1 ? <Check size={19} /> : count}
                  </b>
                )}
              </button>
            );
          })}
        </div>
      </main>
      <dialog
        ref={dialog}
        aria-label={panel}
        className={panel === "크게 보여주기" ? "show" : ""}
        onClose={() => setPanel("")}
      >
        <div className="heading">
          <h2>{panel}</h2>
          <button aria-label="닫기" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {panel === "사용 방법" && (
          <ol>
            <li>장소를 고르거나 기본 표현을 사용하세요.</li>
            <li>그림을 누르면 위에 차례로 담겨요.</li>
            <li>담은 그림을 누르면 옮기거나 지울 수 있어요.</li>
            <li>‘크게 보여주기’를 눌러 상대방에게 보여주세요.</li>
          </ol>
        )}
        {panel === "화면 설정" && (
          <button
            className="option"
            aria-pressed={large}
            onClick={() => setLarge(!large)}
          >
            <MessageSquareText /> 그림과 글자 크게 {large ? "켜짐" : "꺼짐"}
          </button>
        )}
        {panel === "크게 보여주기" && (
          <div className="display">
            {cards.map((c, i) => (
              <div key={i}>
                <Picture card={c} />
              </div>
            ))}
          </div>
        )}
        {panel === "그림 편집" && cards[index] && (
          <>
            <div className="edit">
              <Picture card={cards[index]} />
            </div>
            <div className="tools">
              {([-1, 1] as const).map((d) => (
                <button
                  key={d}
                  disabled={!cards[index + d]}
                  onClick={() => {
                    change(move(cards, index, d));
                    setIndex(index + d);
                  }}
                >
                  {d < 0 ? (
                    <>
                      <ArrowLeft />
                      앞으로
                    </>
                  ) : (
                    <>
                      뒤로
                      <ArrowRight />
                    </>
                  )}
                </button>
              ))}
              <button
                onClick={() => {
                  change(cards.filter((_, i) => i !== index));
                  dialog.current?.close();
                }}
              >
                <Trash2 />
                삭제
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
