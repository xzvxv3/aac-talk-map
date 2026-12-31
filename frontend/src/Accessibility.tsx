import { useEffect, useState, type RefObject } from "react";
import { Contrast, ZoomIn, Check } from "lucide-react";
import "./accessibility.css";

const key = "talk-map:display:v1";
function deviceDisplay() {
  try {
    const settings = JSON.parse(localStorage.getItem(key) ?? "{}");
    return {
      contrast: settings.contrast === true,
      extra: settings.extra === true,
    };
  } catch {
    return { contrast: false, extra: false };
  }
}

// The composer grows with text size, orientation and playback notices.
export function useComposerOffset(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const root = document.documentElement;
    const measure = () => {
      const height =
        getComputedStyle(node).position === "sticky" ? node.offsetHeight : 0;
      root.style.setProperty("--top", height + "px");
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--top");
    };
  }, [ref]);
}

export function useDisplay(large: boolean) {
  const [settings, setSettings] = useState(deviceDisplay);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("contrast", settings.contrast);
    root.classList.toggle("extra", large && settings.extra);
    return () => root.classList.remove("contrast", "extra");
  }, [large, settings]);
  function toggle(id: keyof typeof settings) {
    const next = { ...settings, [id]: !settings[id] };
    setSettings(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  return { settings, toggle, temporary, large };
}

export function DisplayOptions({
  display,
}: {
  display: ReturnType<typeof useDisplay>;
}) {
  return (
    <>
      {(
        [
          { id: "extra", label: "그림 더 크게", Icon: ZoomIn },
          { id: "contrast", label: "고대비", Icon: Contrast },
        ] as const
      ).map(
        ({ id, label, Icon }) =>
          (id !== "extra" || display.large) && (
            <button
              className="option"
              key={id}
              aria-label={label}
              aria-pressed={display.settings[id]}
              onClick={() => display.toggle(id)}
            >
              <Icon />
              {label}
              <span>
                {display.settings[id] ? (
                  <>
                    <Check />
                    켜짐
                  </>
                ) : (
                  "꺼짐"
                )}
              </span>
            </button>
          ),
      )}
      <small className="device-note">
        고대비와 추가 확대는{" "}
        {display.temporary ? "이 화면에서만 유지돼요." : "이 기기에 저장돼요."}
      </small>
    </>
  );
}
