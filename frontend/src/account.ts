import { useEffect, useRef, useState } from "react";
import type { Preferences } from "./preferences";
import type { Card } from "./cards";

export type Sentence = { id: number; text?: string | null; cards: string[] };
export type Session = {
  csrf: string;
  user: null | {
    username: string;
    admin: boolean;
    preferences: Preferences;
    sentences: Sentence[];
  };
};

export class ApiError extends Error {
  constructor(public status: number) {
    super(
      status === 401 || status === 403
        ? "로그인 상태나 권한이 바뀌었어요. 새로고침해 주세요."
        : status === 400 || status === 404
          ? "목록이 바뀌었거나 사용할 수 없는 그림이 있어요. 새로고침해 주세요."
          : "서버에 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.",
    );
  }
}

export async function api(
  path: string,
  method = "GET",
  csrf = "",
  body?: unknown,
) {
  const form = body instanceof URLSearchParams;
  let response;
  try {
    response = await fetch("/api/v1/" + path, {
      method,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        ...(csrf && { "X-CSRF-TOKEN": csrf }),
        ...(!form &&
          body !== undefined && { "Content-Type": "application/json" }),
      },
      body: form ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0);
  }
  if (!response.ok) throw new ApiError(response.status);
  return response;
}

export async function readSession(): Promise<Session | null> {
  try {
    const response = await fetch("/api/v1/session", {
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (response.ok) {
      const data = await response.json();
      if (typeof data?.csrf === "string") return data;
    }
  } catch {
    // The board still works without a session.
  }
  return null;
}

export function sessionChanged() {
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("talk-map:session");
    channel.postMessage("changed");
    channel.close();
  }
  window.location.reload();
}

export function useAccount(session: Session | null) {
  const user = session?.user;
  const csrf = session?.csrf;
  const [sentences, setSentences] = useState(user?.sentences ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preferences, setPreferences] = useState(user?.preferences);
  const confirmed = useRef(preferences);
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    if (!session || !("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel("talk-map:session");
    channel.onmessage = () => window.location.reload();
    return () => channel.close();
  }, [session]);

  function savePreferences(next: Preferences) {
    setPreferences(next);
    // Keep rapid star taps in order. Roll back only the latest unconfirmed state.
    const pending = queue.current.then(async () => {
      try {
        await api("me/preferences", "PUT", csrf, next);
        confirmed.current = next;
        setError("");
      } catch (e) {
        if (queue.current === pending) {
          setPreferences(confirmed.current);
          setError(
            "설정이나 즐겨찾기를 저장하지 못했어요. " + (e as Error).message,
          );
        }
      }
    });
    queue.current = pending;
  }

  async function saveSentence(cards: Card[], text: string) {
    if (busy || !cards.length) return;
    setBusy(true);
    setError("");
    try {
      const response = await api("me/sentences", "POST", csrf, {
        cards: cards.map((c) => c.id),
        text: text || null,
      });
      const saved: Sentence = await response.json();
      setSentences([saved, ...sentences]);
    } catch (e) {
      setError("문장을 저장하지 못했어요. " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api("me/sentences/" + id, "DELETE", csrf);
      setSentences(sentences.filter((s) => s.id !== id));
    } catch (e) {
      setError("문장을 삭제하지 못했어요. " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return {
    user,
    preferences,
    savePreferences,
    sentences,
    saveSentence,
    remove,
    busy,
    error,
  };
}
