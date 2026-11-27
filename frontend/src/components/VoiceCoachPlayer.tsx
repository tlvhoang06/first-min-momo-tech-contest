"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Volume2, Square } from "lucide-react";

interface VoiceCoachPlayerProps {
  script: string;
  riskLevel: "SAFE" | "VERIFY" | "DANGER";
}

const emptySubscribe = () => () => {};

export function VoiceCoachPlayer({ script, riskLevel }: VoiceCoachPlayerProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const supported = useSyncExternalStore(
    emptySubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => true
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [script]);

  const handleToggleSpeak = () => {
    if (!supported) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = "vi-VN";
    utterance.rate = 0.94;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith("vi"));
    if (viVoice) {
      utterance.voice = viVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const title =
    riskLevel === "SAFE"
      ? "Nghe tóm tắt bằng giọng nói"
      : "Nghe lời khuyên trấn an bằng giọng nói";

  return (
    <div className="bg-teal-50/75 px-5 py-5 sm:px-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-[15px] font-bold text-teal-950">{title}</h3>
          <p className="text-sm text-teal-900/75">
            Đọc chậm, rõ ràng bằng tiếng Việt — thuận tiện cho người lớn tuổi
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleSpeak}
          disabled={!supported}
          className={`min-h-[44px] inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors active:scale-[0.98] ${
            isSpeaking
              ? "bg-teal-950 text-white"
              : "bg-teal-700 text-white hover:bg-teal-800"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isSpeaking ? (
            <>
              <Square className="h-4 w-4 fill-current" />
              <span>Dừng đọc</span>
              <span className="ml-1 flex h-4 items-end gap-0.5" aria-hidden>
                <span className="h-full w-1 rounded-full bg-teal-300 animate-voice-wave" />
                <span
                  className="h-full w-1 rounded-full bg-teal-200 animate-voice-wave"
                  style={{ animationDelay: "0.18s" }}
                />
                <span
                  className="h-full w-1 rounded-full bg-teal-300 animate-voice-wave"
                  style={{ animationDelay: "0.35s" }}
                />
              </span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4" />
              <span>Bấm để nghe</span>
            </>
          )}
        </button>
      </div>

      <p className="mt-3.5 text-[16px] leading-[1.7] font-medium text-slate-900">
        “{script}”
      </p>

      {!supported && (
        <p className="mt-2 text-xs text-amber-800">
          Trình duyệt này chưa hỗ trợ đọc giọng nói. Bạn có thể đọc trực tiếp nội dung phía trên.
        </p>
      )}
    </div>
  );
}
