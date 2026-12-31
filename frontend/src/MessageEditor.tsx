import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import "./message.css";

export function MessageEditor({
  original,
  text,
  apply,
}: {
  original: string;
  text: string;
  apply: (text: string) => void;
}) {
  const [draft, setDraft] = useState(text);
  const changed = draft.trim() !== original;
  const invalid = !draft.trim() || (changed && draft.trim().length > 240);
  return (
    <form
      className="message-editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalid) apply(changed ? draft.trim() : "");
      }}
    >
      <label htmlFor="phrase">전달할 문장</label>
      <textarea
        id="phrase"
        rows={3}
        autoFocus
        value={draft}
        aria-describedby="hint"
        onChange={(e) => setDraft(e.target.value)}
      />
      <small id="hint">
        {invalid
          ? "1~240자로 입력해 주세요."
          : changed
            ? draft.trim().length + " / 240자"
            : "그림에 적힌 그대로예요."}
      </small>
      <p>
        수정한 문장은 큰 글씨로 보여요. 그림을 추가하거나 순서를 바꾸면 그림
        문구로 돌아가요.
      </p>
      <button
        type="button"
        className="option"
        onClick={() => setDraft(original)}
      >
        <RotateCcw />
        그림 문구로 되돌리기
      </button>
      <button className="primary" disabled={invalid}>
        <Check />
        적용하기
      </button>
    </form>
  );
}
