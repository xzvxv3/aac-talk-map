import { useEffect, useState } from "react";

export function Offline() {
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    if (!("serviceWorker" in navigator)) {
      setReady(false);
      return;
    }
    navigator.serviceWorker
      .register("/sw.js")
      .then(async (registration) => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (active && worker.state === "redundant" && !registration.active)
            setReady(false);
        });
        await navigator.serviceWorker.ready;
        if (active) setReady(true);
      })
      .catch(() => {
        if (active) setReady(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <p role="status">
      {ready === null
        ? "오프라인 그림판 준비 중…"
        : ready
          ? "오프라인 그림판 준비 완료"
          : "오프라인 그림판을 준비하지 못했어요. 연결 상태와 저장 공간을 확인해 주세요."}
    </p>
  );
}
