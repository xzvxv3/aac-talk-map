import { useCallback, useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";

const key = "talk-map:speech:v1";
const speeds = [0.7, 0.85, 1, 1.15, 1.3];
const defaults = { rate: 1, times: 1, voice: "" };
function readOptions() {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "{}");
    return {
      rate: speeds.includes(value.rate) ? Number(value.rate) : 1,
      times: [1, 2, 3].includes(value.times) ? Number(value.times) : 1,
      voice: typeof value.voice === "string" ? value.voice : "",
    };
  } catch {
    return defaults;
  }
}
const unavailable =
  "이 기기에서 한국어 음성을 재생할 수 없어요. 그림이나 큰 글씨로 보여 주세요.";
const failed =
  "읽어주기가 중단됐어요. 음성 설정을 확인하거나 큰 글씨로 보여 주세요.";

export function useSpeech(text: string, panel: string | null) {
  const synth =
    typeof window.SpeechSynthesisUtterance === "function"
      ? window.speechSynthesis
      : undefined;
  const [options, setOptions] = useState(readOptions);
  const [temporary, setTemporary] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const update = (change: Partial<typeof defaults>) => {
    const next = { ...options, ...change };
    setOptions(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  };
  useEffect(() => {
    if (!synth) return;
    const refresh = () =>
      setVoices(synth.getVoices().filter((v) => /^ko([-_]|$)/i.test(v.lang)));
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    return () => synth.removeEventListener("voiceschanged", refresh);
  }, [synth]);
  const stop = useCallback(() => {
    if (!current.current) return;
    current.current = null;
    clearTimeout(timer.current);
    setPlaying(false);
    synth?.cancel();
  }, [synth]);
  useEffect(() => {
    setError("");
    const hidden = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [text, panel, stop]);

  function toggle() {
    if (playing) {
      stop();
      return;
    }
    setError("");
    if (!text) return;
    if (!synth) return setError(unavailable);
    const selected =
      voices.find((v) => v.voiceURI === options.voice) ??
      voices.find((v) => v.localService);
    if (!selected && synth.getVoices().length) {
      return setError(
        voices.length
          ? "온라인 음성만 있어요. 화면 설정에서 사용할 음성을 선택해 주세요."
          : unavailable,
      );
    }
    const speak = (remaining: number) => {
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        current.current = utterance;
        utterance.lang = "ko-KR";
        if (selected) utterance.voice = selected;
        utterance.rate = options.rate;
        const fail = () => {
          if (current.current !== utterance) return;
          stop();
          setError(failed);
        };
        utterance.onerror = fail;
        utterance.onstart = () => {
          if (current.current !== utterance) return;
          clearTimeout(timer.current);
          timer.current = window.setTimeout(
            fail,
            Math.max(30000, text.length * 1000),
          );
        };
        utterance.onend = () => {
          if (current.current !== utterance) return;
          clearTimeout(timer.current);
          current.current = null;
          if (remaining > 1) speak(remaining - 1);
          else setPlaying(false);
        };
        setPlaying(true);
        timer.current = window.setTimeout(fail, 10000);
        synth.speak(utterance);
      } catch {
        stop();
        setPlaying(false);
        setError(failed);
      }
    };
    speak(options.times);
  }
  return {
    options,
    update,
    voices,
    temporary,
    playing,
    error,
    toggle,
    supported: !!synth,
  };
}
type Props = { speech: ReturnType<typeof useSpeech> };
export function SpeakButton({
  speech,
  disabled = false,
}: Props & { disabled?: boolean }) {
  return (
    <button
      className={"speak" + (speech.playing ? " playing" : "")}
      disabled={disabled}
      onClick={speech.toggle}
    >
      {speech.playing ? (
        <>
          <Square size={18} fill="currentColor" />
          정지
        </>
      ) : (
        <>
          <Volume2 size={21} />
          읽어주기
        </>
      )}
    </button>
  );
}
export function SpeechOptions({ speech }: Props) {
  const { voices, update, options } = speech;
  return (
    <section className="speech-options" aria-label="음성 설정">
      <h3>한국어 읽어주기</h3>
      {!speech.supported ? (
        <p>{unavailable}</p>
      ) : (
        <>
          <label>
            목소리
            <select
              value={
                voices.some((v) => v.voiceURI === options.voice)
                  ? options.voice
                  : ""
              }
              onChange={(e) => update({ voice: e.target.value })}
            >
              <option value="">자동 선택 · 기기 음성 우선</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} · {v.localService ? "기기" : "온라인"}
                </option>
              ))}
            </select>
          </label>
          <label>
            속도
            <select
              value={options.rate}
              onChange={(e) => update({ rate: Number(e.target.value) })}
            >
              {speeds.map((n) => (
                <option key={n} value={n}>
                  {n}배{n === 1 ? " · 보통" : ""}
                </option>
              ))}
            </select>
          </label>
          <label>
            반복
            <select
              value={options.times}
              onChange={(e) => update({ times: Number(e.target.value) })}
            >
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}번
                </option>
              ))}
            </select>
          </label>
          <small>
            {speech.temporary
              ? "음성 설정은 이 화면에서만 유지돼요."
              : "음성 설정은 이 기기에 저장돼요."}{" "}
            온라인 음성은 문장을 기기 밖의 음성 서비스로 보낼 수 있어요.
          </small>
          {!voices.length && (
            <small>
              한국어 음성이 목록에 없어요. 재생되지 않으면 기기에서 한국어
              음성을 설치해 주세요.
            </small>
          )}
        </>
      )}
    </section>
  );
}
