import { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Plus } from "lucide-react";
import { api, ApiError } from "./account";
import { catalog, type BoardData, type Card } from "./cards";

type Entry = Card & { active: boolean; categories: string[] };
const pictures = [...new Map(catalog.map((c) => [c.image, c])).values()];

export function AdminPanel({
  csrf,
  data,
  refresh,
}: {
  csrf: string;
  data: BoardData;
  refresh: () => Promise<void>;
}) {
  const [list, setList] = useState<Entry[]>([]);
  const [draft, setDraft] = useState<Entry | null>(null);
  const [firstImage, setFirstImage] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const response = await api("admin/cards");
      setList(await response.json());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const edit = (next: Entry | null) => {
    setMessage("");
    setError("");
    setFirstImage(next?.image ?? "");
    setDraft(next);
  };
  async function save(card: Entry) {
    setBusy(true);
    setError("");
    const { id, ...body } = card;
    try {
      await api(
        "admin/cards" + (id ? "/" + id : ""),
        id ? "PUT" : "POST",
        csrf,
        body,
      );
      setDraft(null);
      setQuery("");
      setMessage("‘" + card.label + "’ 카드를 저장했어요.");
      await refresh();
      await load();
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 409
          ? "분류마다 보이는 그림이 한 장 이상 필요해요."
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account manage">
      {!draft ? (
        <>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              edit({
                id: "",
                label: "",
                image: "",
                categories: [],
                active: true,
              })
            }
          >
            <Plus />새 카드 만들기
          </button>
          <input
            type="search"
            aria-label="카드 찾기"
            placeholder="카드 이름으로 찾기"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {message && <p role="status">{message}</p>}
          {busy ? (
            <p role="status">카드를 불러오고 있어요…</p>
          ) : (
            <div className="entries">
              {list
                .filter((c) => c.label.includes(query.trim()))
                .map((card) => (
                  <button key={card.id} onClick={() => edit(card)}>
                    <img src={"/cards/" + card.image} alt="" />
                    <span>
                      {card.label}
                      <small>
                        {data.categories
                          .filter((g) => card.categories.includes(g.id))
                          .map((g) => g.name)
                          .join(" · ")}
                      </small>
                    </span>
                    {!card.active && <b>숨김</b>}
                    <ChevronRight size={20} />
                  </button>
                ))}
            </div>
          )}
          <p>공통 표현 네 장은 모든 그림판에 고정돼요.</p>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(draft);
          }}
        >
          <button
            className="back"
            type="button"
            disabled={busy}
            onClick={() => edit(null)}
          >
            <ArrowLeft />
            목록으로
          </button>
          <label>
            카드 이름
            <input
              required
              value={draft.label}
              maxLength={80}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
            />
          </label>
          <fieldset>
            <legend>분류 선택 · 여러 곳에 넣을 수 있어요</legend>
            <div className="groups">
              {data.categories.map((g) => {
                const selected = draft.categories.includes(g.id);
                return (
                  <button
                    type="button"
                    key={g.id}
                    aria-pressed={selected}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        categories: selected
                          ? draft.categories.filter((id) => id !== g.id)
                          : [...draft.categories, g.id],
                      })
                    }
                  >
                    {selected && <Check size={17} />}
                    {g.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend>그림 선택</legend>
            {draft.image && (
              <div className="preview">
                <img src={"/cards/" + draft.image} alt="선택한 그림" />
                {draft.label}
              </div>
            )}
            <div className="pictures">
              {[...pictures]
                .sort(
                  (a, b) =>
                    Number(b.image === firstImage) -
                    Number(a.image === firstImage),
                )
                .map((c) => (
                  <button
                    type="button"
                    key={c.image}
                    aria-pressed={draft.image === c.image}
                    title={c.label}
                    onClick={() => setDraft({ ...draft, image: c.image })}
                  >
                    <img src={"/cards/" + c.image} alt={c.label} />
                  </button>
                ))}
            </div>
          </fieldset>
          <label className="visibility">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
            />
            그림판에 표시
          </label>
          {draft.id && (
            <small>
              수정하면 저장된 문장에도 반영돼요. 다른 뜻의 표현은 새 카드로
              만들어 주세요.
            </small>
          )}
          <button
            className="primary"
            disabled={
              busy ||
              !draft.label.trim() ||
              !draft.image ||
              !draft.categories.length
            }
          >
            카드 저장
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
