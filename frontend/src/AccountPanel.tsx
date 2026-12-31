import { useState } from "react";
import { LogOut, PanelsTopLeft, Star, Trash2, UserRound } from "lucide-react";
import {
  api,
  ApiError,
  sessionChanged,
  type Session,
  type Sentence,
} from "./account";
import type { BoardData, Card } from "./cards";

export function AccountPanel({
  session,
  admin,
  favorites,
}: {
  session: Session | null;
  admin: () => void;
  favorites: () => void;
}) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!session)
    return (
      <>
        <p>
          계정 서버에 연결할 수 없어요. 지금은 기기에서 그림판을 사용할 수
          있어요.
        </p>
        <button className="option" onClick={() => location.reload()}>
          다시 연결하기
        </button>
      </>
    );
  const { user, csrf } = session;
  const authenticate = async (form?: HTMLFormElement) => {
    setBusy(true);
    setError("");
    try {
      if (form) {
        const fields = new FormData(form);
        const username = String(fields.get("username"));
        const password = String(fields.get("password"));
        if (register)
          await api("register", "POST", csrf, { username, password });
        await api(
          "login",
          "POST",
          csrf,
          new URLSearchParams({ username, password }),
        );
      } else await api("logout", "POST", csrf);
      sessionChanged();
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      setError(
        status === 409
          ? "이미 사용 중인 아이디예요. 다른 아이디를 입력해 주세요."
          : status === 401
            ? "아이디와 비밀번호를 확인해 주세요."
            : status === 400
              ? "아이디와 비밀번호의 입력 조건을 확인해 주세요."
              : (e as Error).message,
      );
      setBusy(false);
    }
  };
  return (
    <div className="account">
      {user ? (
        <>
          <div className="identity">
            <UserRound />
            <strong>{user.username}</strong>
            {user.admin && <b>관리자</b>}
          </div>
          <button className="option" onClick={favorites}>
            <Star />
            즐겨찾기와 저장한 문장
          </button>
          {user.admin && (
            <button className="option" onClick={admin}>
              <PanelsTopLeft />
              카드 관리
            </button>
          )}
          <button
            className="option"
            disabled={busy}
            onClick={() => authenticate()}
          >
            <LogOut />
            로그아웃
          </button>
          <p>
            공용 기기에서는 사용 후 로그아웃해 주세요. 로그아웃하면 담아 둔
            그림이 화면에서 지워져요.
          </p>
        </>
      ) : (
        <>
          <div className="switch">
            {["로그인", "회원가입"].map((title, i) => (
              <button
                key={title}
                disabled={busy}
                aria-pressed={register === !!i}
                onClick={() => {
                  setRegister(!!i);
                  setError("");
                }}
              >
                {title}
              </button>
            ))}
          </div>
          <p>
            로그인하면 다른 기기에서도 내 그림과 저장한 문장, 화면 설정을 사용할
            수 있어요.
          </p>
          <form
            method="post"
            key={String(register)}
            onSubmit={(e) => {
              e.preventDefault();
              authenticate(e.currentTarget);
            }}
          >
            <label>
              아이디
              <input
                required
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                pattern="[a-z0-9_]{4,24}"
                title="영문 소문자, 숫자, 밑줄 4~24자"
                maxLength={24}
                placeholder="영문 소문자, 숫자, 밑줄 4~24자"
              />
            </label>
            <label>
              비밀번호
              <input
                required
                name="password"
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                minLength={10}
                maxLength={128}
                placeholder="10~128자"
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy
                ? "잠시만 기다려 주세요"
                : register
                  ? "가입하고 로그인"
                  : "로그인하기"}
            </button>
          </form>
          <p>
            기기에 저장한 즐겨찾기는 계정과 분리돼요. 로그인하면 작성 중인
            그림판이 비워져요.
          </p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function Sentences({
  sentences,
  data,
  restore,
  remove,
  busy,
}: {
  sentences: Sentence[];
  data: BoardData;
  restore: (cards: Card[], text: string) => void;
  remove: (id: number) => void;
  busy: boolean;
}) {
  const [confirm, setConfirm] = useState<number | null>(null);
  const lookup = new Map(
    [...data.common, ...data.categories.flatMap((g) => g.cards)].map((c) => [
      c.id,
      c,
    ]),
  );
  return (
    <section className="sentences" aria-label="저장한 문장">
      <h2>
        저장한 문장 <small>{sentences.length}</small>
      </h2>
      {!sentences.length && <p>그림을 담은 뒤 ‘문장 저장’을 눌러 보세요.</p>}
      {sentences.map(({ id, cards, text }) => {
        const items = cards.map((c) => lookup.get(c));
        const available = items.every((c): c is Card => !!c);
        const label = available
          ? text || items.map((c) => c.label).join(" · ")
          : "숨긴 그림이 있어 불러올 수 없어요";
        return (
          <div className="sentence" key={id}>
            <button
              disabled={!available}
              onClick={() => available && restore(items, text || "")}
            >
              <span className="strip">
                {available &&
                  items
                    .slice(0, 5)
                    .map((card, i) => (
                      <img key={i} src={"/cards/" + card.image} alt="" />
                    ))}
                {available && items.length > 5 && <b>+{items.length - 5}</b>}
              </span>
              {label}
            </button>
            {confirm === id ? (
              <div>
                <button
                  disabled={busy}
                  onClick={() => {
                    remove(id);
                    setConfirm(null);
                  }}
                >
                  삭제 확인
                </button>
                <button onClick={() => setConfirm(null)}>취소</button>
              </div>
            ) : (
              <button
                aria-label={label + " 문장 삭제"}
                onClick={() => setConfirm(id)}
              >
                <Trash2 size={20} />
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
