import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Mic, Square, Sparkles, RotateCcw } from "lucide-react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { toast } from "sonner";
import { useAppDesign } from "@/contexts/AppDesignContext";
import type { AppDesignConfig } from "@/lib/app-design";
import type { AnalysisResult, SkillScores } from "@/lib/analysis-types";
import { CefrScaleBar } from "@/components/CefrScaleBar";
import { DetailedResults } from "@/components/DetailedResults";
import type { AudioMetrics } from "@/lib/analysis-types";
import { startSpeechMetrics, type SpeechMetricsCapture } from "@/lib/speech-metrics";
import { LanguageFlagBadge, LanguageFlagWatermark, FlagImage } from "@/components/LanguageFlag";
import { resolveLanguageFlag } from "@/lib/language-flags";
import { analyzeSpeechFn } from "@/lib/analysis.functions";
import { toUserFriendlyError } from "@/lib/user-error";
import {
  checkMicrophoneSupport,
  createMediaRecorder,
  MicrophoneError,
  probeMicrophonePermission,
  requestMicrophoneStream,
} from "@/lib/microphone";

type AppState = "idle" | "recording" | "analyzing" | "results" | "error";

const analyzingSteps = [
  "Ses işleniyor...",
  "Dil ve transkripsiyon...",
  "Ses profili analizi...",
  "Detaylı rapor hazırlanıyor...",
  "Kaynaklar öneriliyor...",
];

const SKILL_LABELS: Record<keyof SkillScores, string> = {
  pronunciation: "Pronunciation",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  fluency: "Fluency",
};

function formatTime(s: number) {
  const m = Math.floor(s / 60)
    .toString()
    .padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

function getPreviewState(): AppState | null {
  if (typeof window === "undefined") return null;
  const preview = new URLSearchParams(window.location.search).get("preview");
  if (preview === "idle" || preview === "recording" || preview === "analyzing" || preview === "results") {
    return preview;
  }
  return null;
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const PREVIEW_RESULT: AnalysisResult = {
  success: true,
  id: "preview",
  cefrLevel: "B2",
  cefrDescription: "Upper Intermediate",
  confidence: 0.82,
  scores: { pronunciation: 78, grammar: 71, vocabulary: 85, fluency: 80 },
  feedback: "Önizleme modu — gerçek analiz değil.",
  transcript: "Preview mode sample transcript.",
  durationSec: 35,
  createdAt: new Date().toISOString(),
  languageAnalysis: {
    primaryLanguage: "English",
    primaryCode: "en",
    isMixed: true,
    mixSummary: "Kayıt yaklaşık %70 İngilizce ve %30 Türkçe karışık.",
    languages: [
      {
        language: "English",
        code: "en",
        sharePercent: 70,
        cefrLevel: "B2",
        cefrDescription: "Upper Intermediate",
      },
      {
        language: "Turkish",
        code: "tr",
        sharePercent: 30,
        cefrLevel: "C1",
        cefrDescription: "Advanced",
      },
    ],
  },
  detailedAnalysis: {
    executiveSummary:
      "İngilizce konuşmanız genel olarak üst orta seviyede. Akıcılık güçlü; telaffuzda Türkçe aksan izleri var.",
    voiceProfile: {
      speechRateWpm: 128,
      speechRateLabel: "normal",
      tone: "Samimi ve kendinden emin",
      toneScore: 78,
      voiceQualityScore: 74,
      voiceQualityNotes: "Ses net; hafif arka plan gürültüsü var.",
      perceivedGender: "belirsiz",
      genderConfidence: 0.35,
      accent: "Türk aksanlı İngilizce",
      accentNotes: "th ve r seslerinde Türkçe etki",
      stressAndEmphasis: "Kelime vurgusu genelde doğru",
      intonation: "Soru cümlelerinde tonlama doğal",
      clarityScore: 76,
      pausePattern: "Düşünürken kısa duraklamalar",
      energyLevel: "orta",
    },
    strengths: ["İyi kelime dağarcığı", "Akıcı konuşma", "Kendini ifade etme"],
    weaknesses: ["th sesi", "Uzun cümlelerde gramer", "Bağlaç çeşitliliği"],
    skillNotes: {
      pronunciation: "Genel telaffuz anlaşılır.",
      grammar: "Zaman kullanımı iyi.",
      vocabulary: "B2 seviyesinde kelimeler.",
      fluency: "Akıcı ve doğal ritim.",
    },
    transcriptBreakdown: {
      sentences: [
        {
          text: "I think learning English is very important for my career.",
          hasErrors: true,
          analysis: "Cümle akıcı; 'think' kelimesinde hafif aksan var.",
          words: [
            { text: "I", isCorrect: true },
            { text: "think", isCorrect: false, issueType: "pronunciation", correction: "think", note: "th sesi" },
            { text: "learning", isCorrect: true },
            { text: "English", isCorrect: true },
            { text: "is", isCorrect: true },
            { text: "very", isCorrect: true },
            { text: "important", isCorrect: true },
            { text: "for", isCorrect: true },
            { text: "my", isCorrect: true },
            { text: "career.", isCorrect: true },
          ],
        },
        {
          text: "I practice every day with different resources.",
          hasErrors: false,
          analysis: "Gramer ve kelime seçimi doğru.",
          words: [
            { text: "I", isCorrect: true },
            { text: "practice", isCorrect: true },
            { text: "every", isCorrect: true },
            { text: "day", isCorrect: true },
            { text: "with", isCorrect: true },
            { text: "different", isCorrect: true },
            { text: "resources.", isCorrect: true },
          ],
        },
      ],
      errorCount: 1,
      wordCount: 17,
    },
    resources: [
      {
        title: "English Grammar in Use",
        authorOrChannel: "Raymond Murphy",
        type: "book",
        level: "B2",
        reason: "Gramer pekiştirme",
        url: "https://www.cambridge.org/",
      },
      {
        title: "BBC Learning English",
        authorOrChannel: "BBC",
        type: "youtube",
        level: "B2",
        reason: "Telaffuz pratiği",
        url: "https://www.youtube.com/@bbclearningenglish",
      },
    ],
    weeklyPlan: ["Pzt: 15 dk dinleme", "Sal: telaffuz", "Çar: gramer", "Per: konuşma", "Cum: tekrar"],
    nextMilestone: "C1 için akademik kelime çalışın",
    investorNote: "Önizleme modu — gerçek analiz değil.",
  },
};

export default function LingoScan() {
  const { design } = useAppDesign();
  const [mounted, setMounted] = useState(false);
  const [preview, setPreview] = useState<AppState | null>(null);
  const [state, setState] = useState<AppState>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [micReady, setMicReady] = useState<boolean | null>(null);
  const [micHint, setMicHint] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const elapsedRef = useRef(0);
  const metricsCaptureRef = useRef<SpeechMetricsCapture | null>(null);

  useEffect(() => {
    const previewState = getPreviewState();
    setPreview(previewState);
    if (previewState) {
      setState(previewState);
      if (previewState === "recording") setElapsed(42);
      if (previewState === "results") setResult(PREVIEW_RESULT);
    }
    setMounted(true);

    const support = checkMicrophoneSupport();
    if (!support.supported) {
      setMicReady(false);
      setMicHint(support.reason ?? "Mikrofon kullanılamıyor");
      return;
    }

    void probeMicrophonePermission().then((perm) => {
      if (perm === "granted") setMicReady(true);
      else if (perm === "denied") {
        setMicReady(false);
        setMicHint("Mikrofon izni reddedildi. Adres çubuğundaki kilit simgesinden izin verin.");
      } else {
        setMicReady(null);
        setMicHint("Kayıt için mikrofon izni gerekecek (localhost desteklenir).");
      }
    });
  }, []);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopStream();
    };
  }, [stopStream]);

  useEffect(() => {
    if (preview || state !== "analyzing") return;
    setStepIdx(0);
    const stepInt = setInterval(
      () => setStepIdx((i) => (i + 1) % analyzingSteps.length),
      1500,
    );
    return () => clearInterval(stepInt);
  }, [state, preview]);

  const runAnalysis = async (blob: Blob, durationSec: number, audioMetrics?: AudioMetrics) => {
    setState("analyzing");
    setErrorMsg(null);

    try {
      const audioBase64 = await blobToBase64(blob);
      const response = await analyzeSpeechFn({
        data: {
          audioBase64,
          mimeType: blob.type || "audio/webm",
          durationSec,
          audioMetrics,
        },
      });

      if (!response.success) {
        const msg = toUserFriendlyError(response.error);
        setErrorMsg(msg);
        setState("error");
        toast.error(msg);
        return;
      }

      setResult(response);
      setState("results");
      const primaryFlag = resolveLanguageFlag(
        response.languageAnalysis.primaryCode,
        response.languageAnalysis.primaryLanguage,
      );
      const langLabel = response.languageAnalysis.isMixed
        ? `${response.languageAnalysis.primaryLanguage} (karışık)`
        : response.languageAnalysis.primaryLanguage;
      toast.success(`${primaryFlag.country} · ${langLabel}: ${response.cefrLevel}`);
    } catch (err) {
      const msg = toUserFriendlyError(err);
      setErrorMsg(msg);
      setState("error");
      toast.error(msg);
    }
  };

  const startRecording = async () => {
    if (preview) return;

    try {
      const stream = await requestMicrophoneStream();
      streamRef.current = stream;
      metricsCaptureRef.current = startSpeechMetrics(stream);
      setMicReady(true);
      setMicHint(null);

      const recorder = createMediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioMetrics = metricsCaptureRef.current?.stop();
        metricsCaptureRef.current = null;
        stopStream();
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        await runAnalysis(blob, elapsedRef.current, audioMetrics);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      elapsedRef.current = 0;
      setElapsed(0);
      setState("recording");

      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
      }, 1000);
    } catch (err) {
      const msg =
        err instanceof MicrophoneError
          ? err.message
          : "Mikrofon erişimi reddedildi. Tarayıcı izinlerini kontrol edin.";
      toast.error(msg);
      setErrorMsg(msg);
      setMicReady(false);
      setMicHint(msg);
      setState("error");
    }
  };

  const stopRecording = () => {
    if (preview) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleReset = () => {
    setResult(null);
    setErrorMsg(null);
    setState("idle");
  };

  const { colors, layout } = design;
  const primaryFlag =
    state === "results" && result
      ? resolveLanguageFlag(result.languageAnalysis.primaryCode, result.languageAnalysis.primaryLanguage)
      : null;

  if (!mounted) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center p-4"
        style={{
          background: `linear-gradient(160deg, ${colors.backgroundStart} 0%, ${colors.backgroundMid} 50%, ${colors.backgroundEnd} 100%)`,
        }}
      >
        <div
          className="relative w-full overflow-hidden shadow-2xl backdrop-blur-xl flex items-center justify-center"
          style={{
            maxWidth: layout.frameMaxWidth,
            height: layout.frameHeight,
            borderRadius: layout.frameRadius,
            background: colors.frameBackground,
            border: `1px solid ${colors.frameBorder}`,
          }}
        >
          <p className="text-sm" style={{ color: colors.textSecondary }}>
            Yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4"
      style={{
        background: `linear-gradient(160deg, ${colors.backgroundStart} 0%, ${colors.backgroundMid} 50%, ${colors.backgroundEnd} 100%)`,
      }}
    >
      <div
        className="relative w-full overflow-hidden shadow-2xl backdrop-blur-xl"
        style={{
          maxWidth: layout.frameMaxWidth,
          height: layout.frameHeight,
          borderRadius: layout.frameRadius,
          background: colors.frameBackground,
          border: `1px solid ${colors.frameBorder}`,
        }}
      >
        <div
          className="pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full blur-3xl"
          style={{ background: colors.glowPrimary }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full blur-3xl"
          style={{ background: colors.glowSecondary }}
        />

        {primaryFlag && <LanguageFlagWatermark flag={primaryFlag} />}

        <div className="relative z-10 h-full flex flex-col items-center justify-between px-6 py-10">
          <header className="w-full flex items-center justify-between" style={{ color: colors.textPrimary }}>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5" style={{ color: colors.primary }} />
              <span className="font-semibold tracking-tight">{design.brand.appName}</span>
            </div>
            <span className="text-xs uppercase tracking-widest" style={{ color: colors.textMuted }}>
              {state}
            </span>
          </header>

          <div
            className={`flex-1 w-full flex min-h-0 ${
              state === "results" ? "items-start overflow-hidden" : "items-center justify-center"
            }`}
          >
            <AnimatePresence mode="wait">
              {state === "idle" && (
                <IdleView
                  key="idle"
                  design={design}
                  onStart={startRecording}
                  micReady={micReady}
                  micHint={micHint}
                />
              )}
              {state === "recording" && (
                <RecordingView
                  key="rec"
                  design={design}
                  elapsed={elapsed}
                  onStop={stopRecording}
                />
              )}
              {state === "analyzing" && (
                <AnalyzingView key="ana" design={design} text={analyzingSteps[stepIdx]} />
              )}
              {state === "results" && result && (
                <ResultsView key="res" design={design} result={result} onReset={handleReset} />
              )}
              {state === "error" && (
                <ErrorView
                  key="err"
                  design={design}
                  message={errorMsg ?? "Bir hata oluştu"}
                  onRetry={handleReset}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

function IdleView({
  design,
  onStart,
  micReady,
  micHint,
}: {
  design: AppDesignConfig;
  onStart: () => void;
  micReady: boolean | null;
  micHint: string | null;
}) {
  const { colors, layout, copy } = design;
  const micSize = layout.micButtonSize;
  const iconSize = Math.round(micSize * 0.35);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center gap-8"
    >
      <div className="relative" style={{ width: micSize, height: micSize }}>
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: `${colors.primary}66` }}
          animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
        />
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: `${colors.secondary}4d` }}
          animate={{ scale: [1, 1.7, 1], opacity: [0.4, 0, 0.4] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut", delay: 0.6 }}
        />
        <motion.button
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.03 }}
          onClick={onStart}
          className="relative rounded-full text-white flex items-center justify-center"
          style={{
            width: micSize,
            height: micSize,
            background: `linear-gradient(to bottom right, ${colors.primary}, ${colors.secondary})`,
            boxShadow: `0 20px 60px -15px ${colors.primary}99`,
          }}
          aria-label="Start recording"
        >
          <Mic style={{ width: iconSize, height: iconSize }} strokeWidth={1.75} />
        </motion.button>
      </div>
      <div className="text-center max-w-xs">
        <p className="text-xl font-semibold tracking-tight" style={{ color: colors.textPrimary }}>
          {copy.idleTitle}
        </p>
        <p className="text-sm mt-2" style={{ color: colors.textSecondary }}>
          {copy.idleSubtitle}
        </p>
        {micHint && (
          <p
            className="text-xs mt-3 px-3 py-2 rounded-lg"
            style={{
              color: micReady === false ? colors.stopButton : colors.textMuted,
              background: colors.cardBackground,
              border: `1px solid ${colors.cardBorder}`,
            }}
          >
            {micHint}
          </p>
        )}
      </div>
    </motion.div>
  );
}

function RecordingView({
  design,
  elapsed,
  onStop,
}: {
  design: AppDesignConfig;
  elapsed: number;
  onStop: () => void;
}) {
  const { colors, layout, copy } = design;
  const stopSize = layout.stopButtonSize;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col items-center gap-10"
    >
      <Waveform design={design} />
      <div className="text-center">
        <p className="font-mono text-3xl tabular-nums" style={{ color: colors.textPrimary }}>
          {formatTime(elapsed)}
        </p>
        <p className="text-sm mt-1 tracking-wide" style={{ color: colors.textSecondary }}>
          {copy.recordingLabel}
        </p>
      </div>
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={onStop}
        className="rounded-full backdrop-blur shadow-xl flex items-center justify-center"
        style={{
          width: stopSize,
          height: stopSize,
          background: colors.cardBackground,
          border: `1px solid ${colors.cardBorder}`,
          color: colors.stopButton,
        }}
        aria-label="Stop recording"
      >
        <Square className="w-8 h-8 fill-current" />
      </motion.button>
    </motion.div>
  );
}

function Waveform({ design }: { design: AppDesignConfig }) {
  const { colors } = design;
  const bars = Array.from({ length: 28 });

  return (
    <div className="flex items-center justify-center gap-1.5 h-24">
      {bars.map((_, i) => (
        <motion.span
          key={i}
          className="w-1.5 rounded-full"
          style={{
            background: `linear-gradient(to bottom, ${colors.primary}, ${colors.secondary})`,
            height: "30%",
          }}
          animate={{ height: ["20%", "90%", "35%", "70%", "20%"] }}
          transition={{
            duration: 1.1 + (i % 5) * 0.15,
            repeat: Infinity,
            ease: "easeInOut",
            delay: (i % 7) * 0.08,
          }}
        />
      ))}
    </div>
  );
}

function AnalyzingView({ design, text }: { design: AppDesignConfig; text: string }) {
  const { colors } = design;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center gap-10"
    >
      <div className="relative w-40 h-40">
        <motion.div
          className="absolute inset-0 rounded-full border-4"
          style={{ borderColor: `${colors.primary}80` }}
        />
        <motion.div
          className="absolute inset-0 rounded-full border-4 border-transparent"
          style={{
            borderTopColor: colors.primary,
            borderRightColor: colors.secondary,
            boxShadow: `0 0 40px ${colors.primary}66`,
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <Sparkles className="w-8 h-8" style={{ color: colors.primary }} />
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={text}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="tracking-wide text-center px-4"
          style={{ color: colors.textPrimary }}
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </motion.div>
  );
}

function ErrorView({
  design,
  message,
  onRetry,
}: {
  design: AppDesignConfig;
  message: string;
  onRetry: () => void;
}) {
  const { colors } = design;
  const displayMessage = toUserFriendlyError(message);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-6 px-4 text-center"
    >
      <AlertCircle className="w-12 h-12" style={{ color: colors.stopButton }} />
      <p className="text-sm" style={{ color: colors.textPrimary }}>
        {displayMessage}
      </p>
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={onRetry}
        className="flex items-center gap-2 px-6 py-3 rounded-full text-white font-medium"
        style={{
          background: `linear-gradient(to right, ${colors.primary}, ${colors.secondary})`,
        }}
      >
        <RotateCcw className="w-4 h-4" />
        Tekrar Dene
      </motion.button>
    </motion.div>
  );
}

function LanguageBreakdown({
  design,
  analysis,
}: {
  design: AppDesignConfig;
  analysis: AnalysisResult["languageAnalysis"];
}) {
  const { colors } = design;
  const primaryFlag = resolveLanguageFlag(analysis.primaryCode, analysis.primaryLanguage);

  return (
    <div
      className="w-full rounded-2xl backdrop-blur px-4 py-3 space-y-2"
      style={{
        background: colors.cardBackground,
        border: `1px solid ${colors.cardBorder}`,
      }}
    >
      <div className="flex items-center gap-2">
        <LanguageFlagBadge flag={primaryFlag} size="md" />
        <p className="text-xs font-semibold" style={{ color: colors.textPrimary }}>
          Dil Analizi
        </p>
        {analysis.isMixed && (
          <span
            className="text-[10px] px-2 py-0.5 rounded-full"
            style={{ background: `${colors.secondary}22`, color: colors.secondary }}
          >
            Karışık dil
          </span>
        )}
      </div>
      <p className="text-xs" style={{ color: colors.textSecondary }}>
        {analysis.mixSummary}
      </p>
      <div className="space-y-1.5">
        {analysis.languages.map((lang) => {
          const langFlag = resolveLanguageFlag(lang.code, lang.language);
          return (
          <div
            key={`${lang.code}-${lang.language}`}
            className="flex items-center justify-between text-xs rounded-lg px-2 py-1.5"
            style={{ background: `${colors.primary}11` }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FlagImage flag={langFlag} size="sm" className="shrink-0" />
              <div className="min-w-0">
                <span className="font-medium block truncate" style={{ color: colors.textPrimary }}>
                  {lang.language}
                </span>
                <span className="text-[10px]" style={{ color: colors.textMuted }}>
                  {langFlag.country} · {lang.sharePercent}%
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="font-bold" style={{ color: colors.primary }}>
                {lang.cefrLevel}
              </span>
              <span className="ml-1" style={{ color: colors.textMuted }}>
                {lang.cefrDescription}
              </span>
            </div>
          </div>
        );
        })}
      </div>
    </div>
  );
}

function ResultsView({
  design,
  result,
  onReset,
}: {
  design: AppDesignConfig;
  result: AnalysisResult;
  onReset: () => void;
}) {
  const { colors, chart, copy } = design;
  const [chartReady, setChartReady] = useState(false);
  const primaryFlag = resolveLanguageFlag(
    result.languageAnalysis.primaryCode,
    result.languageAnalysis.primaryLanguage,
  );

  useEffect(() => {
    setChartReady(true);
  }, []);

  const chartData = (Object.keys(result.scores) as (keyof SkillScores)[]).map((key) => ({
    skill: SKILL_LABELS[key],
    value: result.scores[key],
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full h-full overflow-y-auto flex flex-col items-center gap-4 px-1 pb-6 relative z-10"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="px-6 py-3 rounded-2xl backdrop-blur shadow-lg text-center relative z-10"
        style={{
          background: colors.cardBackground,
          border: `1px solid ${colors.cardBorder}`,
        }}
      >
        <div className="flex justify-center mb-1">
          <LanguageFlagBadge flag={primaryFlag} size="lg" />
        </div>
        <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: colors.textMuted }}>
          {copy.levelLabel}
        </p>
        <p
          className="text-3xl font-bold"
          style={{
            backgroundImage: `linear-gradient(to right, ${colors.primary}, ${colors.secondary})`,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          {result.cefrLevel}
        </p>
        <p className="text-xs" style={{ color: colors.textSecondary }}>
          {result.cefrDescription}
        </p>
        <p className="text-[10px] mt-1 flex items-center justify-center gap-1.5" style={{ color: colors.textMuted }}>
          <FlagImage flag={primaryFlag} size="sm" />
          <span>
            Güven: {Math.round(result.confidence * 100)}% · {result.languageAnalysis.primaryLanguage}
            {result.languageAnalysis.isMixed && " (karışık)"}
          </span>
        </p>
        <p className="text-[9px] mt-0.5" style={{ color: colors.textMuted }}>
          {primaryFlag.country}
        </p>
      </motion.div>

      <CefrScaleBar design={design} activeLevel={result.cefrLevel} />

      <LanguageBreakdown design={design} analysis={result.languageAnalysis} />

      <p className="text-xs text-center px-2" style={{ color: colors.textSecondary }}>
        {result.feedback}
      </p>

      <div className="w-full h-52 -mt-1">
        {chartReady ? (
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chartData} outerRadius="75%">
              <PolarGrid stroke={chart.gridColor} />
              <PolarAngleAxis dataKey="skill" tick={{ fill: chart.labelColor, fontSize: 10 }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                dataKey="value"
                stroke={chart.radarStroke}
                fill="url(#radarFill)"
                fillOpacity={0.7}
                isAnimationActive
                animationDuration={900}
              />
              <defs>
                <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={chart.radarFillStart} stopOpacity={0.7} />
                  <stop offset="100%" stopColor={chart.radarFillEnd} stopOpacity={0.5} />
                </linearGradient>
              </defs>
            </RadarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-xs" style={{ color: colors.textMuted }}>
            Grafik yükleniyor...
          </div>
        )}
      </div>

      <div className="w-full grid grid-cols-2 gap-2 text-xs">
        {chartData.map((s) => (
          <div
            key={s.skill}
            className="rounded-xl backdrop-blur px-3 py-2 flex justify-between"
            style={{
              background: colors.cardBackground,
              border: `1px solid ${colors.cardBorder}`,
            }}
          >
            <span style={{ color: colors.textSecondary }}>{s.skill}</span>
            <span className="font-semibold" style={{ color: colors.textPrimary }}>
              {s.value}%
            </span>
          </div>
        ))}
      </div>

      <DetailedResults design={design} result={result} />

      <motion.button
        whileTap={{ scale: 0.96 }}
        whileHover={{ scale: 1.02 }}
        onClick={onReset}
        className="mt-1 flex items-center gap-2 px-6 py-3 rounded-full text-white font-medium shadow-lg"
        style={{
          background: `linear-gradient(to right, ${colors.primary}, ${colors.secondary})`,
          boxShadow: `0 10px 25px -5px ${colors.primary}4d`,
        }}
      >
        <RotateCcw className="w-4 h-4" />
        {copy.newAnalysisLabel}
      </motion.button>
    </motion.div>
  );
}
