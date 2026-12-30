import { Check, Star, ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import { type Card } from "./cards";

export function Picture({ card }: { card: Card }) {
  return (
    <>
      <img draggable="false" src={"/cards/" + card.image} alt="" />
      <span>{card.label}</span>
    </>
  );
}

type TileProps = {
  card: Card;
  count: number;
  add: () => void;
  favorite?: boolean;
  toggle?: () => void;
};

export function Tile({ card, count, add, favorite, toggle }: TileProps) {
  return (
    <div className={"tile" + (count ? " selected" : "")} data-card={card.id}>
      <button
        className="choose"
        onClick={add}
        aria-label={card.label}
        aria-describedby={count ? "count-" + card.id : undefined}
      >
        <Picture card={card} />
        {count > 0 && (
          <b>
            <span className="sr" id={"count-" + card.id}>
              {count}개 선택됨
            </span>
            {count === 1 ? (
              <Check size={17} />
            ) : (
              <span aria-hidden>{count}</span>
            )}
          </b>
        )}
      </button>
      {toggle && (
        <button
          aria-label={card.label + " 즐겨찾기"}
          aria-pressed={favorite}
          className="star"
          onClick={toggle}
        >
          <Star fill={favorite ? "#ffc53d" : "none"} />
        </button>
      )}
    </div>
  );
}

export function Editor({
  cards,
  index,
  shift,
  remove,
}: {
  cards: Card[];
  index: number;
  shift: (delta: 1 | -1) => void;
  remove: () => void;
}) {
  return (
    <>
      <div className="edit" aria-live="polite">
        <Picture card={cards[index]} />
        <small>
          전체 {cards.length}장 중 {index + 1}번째
        </small>
      </div>
      <div className="tools">
        <button disabled={!index} onClick={() => shift(-1)}>
          <ArrowLeft />
          앞으로
        </button>
        <button disabled={index === cards.length - 1} onClick={() => shift(1)}>
          뒤로
          <ArrowRight />
        </button>
        <button onClick={remove}>
          <Trash2 />
          삭제
        </button>
      </div>
    </>
  );
}

export function Presentation({ cards }: { cards: Card[] }) {
  return (
    <div
      className={
        "display " +
        (cards.length === 1 ? "solo" : cards.length === 2 ? "pair" : "many")
      }
    >
      {cards.map((card, i) => (
        <div key={i}>
          <Picture card={card} />
        </div>
      ))}
    </div>
  );
}
