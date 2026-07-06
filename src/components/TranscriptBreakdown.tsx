import { AlertCircle, CheckCircle2, FileText } from "lucide-react";
import type { AppDesignConfig } from "@/lib/app-design";
import type { TranscriptBreakdown, TranscriptWord } from "@/lib/analysis-types";

const ISSUE_LABELS: Record<NonNullable<TranscriptWord["issueType"]>, string> = {
  pronunciation: "Telaffuz",
  grammar: "Gramer",
  vocabulary: "Kelime",
  fluency: "Akıcılık",
  mixed_language: "Karışık dil",
};

function WordToken({
  word,
  errorColor,
  textColor,
}: {
  word: TranscriptWord;
  errorColor: string;
  textColor: string;
}) {
  if (word.isCorrect) {
    return (
      <span className="text-[11px] leading-relaxed" style={{ color: textColor }}>
        {word.text}
      </span>
    );
  }

  return (
    <span className="relative inline-flex flex-col items-start group">
      <span
        className="text-[11px] font-semibold px-1 py-0.5 rounded underline decoration-2"
        style={{
          color: errorColor,
          backgroundColor: `${errorColor}18`,
          textDecorationColor: errorColor,
        }}
        title={word.note ?? word.correction}
      >
        {word.text}
      </span>
      {(word.correction || word.note) && (
        <span
          className="text-[9px] leading-tight mt-0.5 max-w-[120px]"
          style={{ color: errorColor }}
        >
          {word.correction && word.correction !== word.text ? `→ ${word.correction}` : null}
          {word.note ? ` ${word.note}` : null}
        </span>
      )}
      {word.issueType && (
        <span className="text-[8px] uppercase tracking-wide opacity-80" style={{ color: errorColor }}>
          {ISSUE_LABELS[word.issueType]}
        </span>
      )}
    </span>
  );
}

export function TranscriptBreakdownView({
  design,
  breakdown,
}: {
  design: AppDesignConfig;
  breakdown: TranscriptBreakdown;
}) {
  const { colors } = design;
  const errorColor = colors.stopButton;

  return (
    <div
      className="w-full rounded-2xl backdrop-blur px-4 py-3 space-y-3"
      style={{ background: colors.cardBackground, border: `1px solid ${colors.cardBorder}` }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4" style={{ color: colors.primary }} />
          <p className="text-xs font-semibold" style={{ color: colors.textPrimary }}>
            Konuşma Transkripti
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1" style={{ color: colors.textMuted }}>
            <CheckCircle2 className="w-3 h-3" style={{ color: colors.primary }} />
            {breakdown.wordCount - breakdown.errorCount} doğru
          </span>
          {breakdown.errorCount > 0 && (
            <span className="flex items-center gap-1 font-medium" style={{ color: errorColor }}>
              <AlertCircle className="w-3 h-3" />
              {breakdown.errorCount} hatalı
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-[10px]">
        <span className="flex items-center gap-1" style={{ color: colors.textSecondary }}>
          <span className="w-2 h-2 rounded-full" style={{ background: colors.textPrimary }} />
          Doğru kelime
        </span>
        <span className="flex items-center gap-1" style={{ color: errorColor }}>
          <span className="w-2 h-2 rounded-full" style={{ background: errorColor }} />
          Hatalı kelime
        </span>
      </div>

      <div className="space-y-3">
        {breakdown.sentences.map((sentence, idx) => (
          <div
            key={`${idx}-${sentence.text.slice(0, 24)}`}
            className="rounded-xl p-2.5 space-y-2"
            style={{
              background: sentence.hasErrors ? `${errorColor}08` : `${colors.primary}08`,
              border: `1px solid ${sentence.hasErrors ? `${errorColor}33` : colors.cardBorder}`,
            }}
          >
            <div className="flex flex-wrap gap-x-1.5 gap-y-2">
              {sentence.words.map((word, wordIdx) => (
                <WordToken
                  key={`${idx}-${wordIdx}-${word.text}`}
                  word={word}
                  errorColor={errorColor}
                  textColor={colors.textPrimary}
                />
              ))}
            </div>
            <p className="text-[10px] leading-relaxed" style={{ color: colors.textSecondary }}>
              {sentence.analysis}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
