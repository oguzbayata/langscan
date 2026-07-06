import type { ReactNode } from "react";
import {
  BookOpen,
  Calendar,
  ExternalLink,
  Mic2,
  Sparkles,
  Target,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Volume2,
  Youtube,
} from "lucide-react";
import type { AppDesignConfig } from "@/lib/app-design";
import type { AnalysisResult, LearningResource } from "@/lib/analysis-types";
import { TranscriptBreakdownView } from "@/components/TranscriptBreakdown";

const RESOURCE_ICONS: Record<LearningResource["type"], typeof BookOpen> = {
  book: BookOpen,
  course: Target,
  youtube: Youtube,
  podcast: Volume2,
  app: Sparkles,
};

const RESOURCE_LABELS: Record<LearningResource["type"], string> = {
  book: "Kitap",
  course: "Kurs",
  youtube: "YouTube",
  podcast: "Podcast",
  app: "Uygulama",
};

function ScoreBar({
  label,
  value,
  color,
  muted,
}: {
  label: string;
  value: number;
  color: string;
  muted: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px]">
        <span style={{ color: muted }}>{label}</span>
        <span className="font-semibold" style={{ color }}>{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-black/5 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

function SectionCard({
  design,
  title,
  icon,
  children,
}: {
  design: AppDesignConfig;
  title: string;
  icon: ReactNode;
  children: React.ReactNode;
}) {
  const { colors } = design;
  return (
    <div
      className="w-full rounded-2xl backdrop-blur px-4 py-3 space-y-2"
      style={{ background: colors.cardBackground, border: `1px solid ${colors.cardBorder}` }}
    >
      <div className="flex items-center gap-2">
        <span style={{ color: colors.primary }}>{icon}</span>
        <p className="text-xs font-semibold" style={{ color: colors.textPrimary }}>{title}</p>
      </div>
      {children}
    </div>
  );
}

export function DetailedResults({
  design,
  result,
}: {
  design: AppDesignConfig;
  result: AnalysisResult;
}) {
  const { colors } = design;
  const d = result.detailedAnalysis;
  const v = d.voiceProfile;

  return (
    <div className="w-full space-y-3">
      <SectionCard design={design} title="Özet Rapor" icon={<TrendingUp className="w-4 h-4" />}>
        <p className="text-xs leading-relaxed" style={{ color: colors.textSecondary }}>
          {d.executiveSummary}
        </p>
        <p className="text-[10px] italic" style={{ color: colors.textMuted }}>
          {d.investorNote}
        </p>
      </SectionCard>

      <TranscriptBreakdownView design={design} breakdown={d.transcriptBreakdown} />

      <SectionCard design={design} title="Ses Profili" icon={<Mic2 className="w-4 h-4" />}>
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <Metric label="Konuşma Hızı" value={`${v.speechRateWpm} kel/dk`} sub={v.speechRateLabel} colors={colors} />
          <Metric label="Ton" value={`${v.toneScore}%`} sub={v.tone} colors={colors} />
          <Metric label="Ses Kalitesi" value={`${v.voiceQualityScore}%`} sub={v.energyLevel} colors={colors} />
          <Metric label="Netlik" value={`${v.clarityScore}%`} sub={v.pausePattern.slice(0, 40)} colors={colors} />
          <Metric label="Algılanan Cinsiyet" value={v.perceivedGender} sub={`%${Math.round(v.genderConfidence * 100)} güven`} colors={colors} />
          <Metric label="Aksan" value={v.accent} sub={v.accentNotes.slice(0, 50)} colors={colors} />
        </div>
        <div className="space-y-1.5 pt-1">
          <ScoreBar label="Ton skoru" value={v.toneScore} color={colors.primary} muted={colors.textMuted} />
          <ScoreBar label="Ses kalitesi" value={v.voiceQualityScore} color={colors.secondary} muted={colors.textMuted} />
          <ScoreBar label="Netlik" value={v.clarityScore} color={colors.primary} muted={colors.textMuted} />
        </div>
        <p className="text-[10px]" style={{ color: colors.textSecondary }}>
          <strong>Vurgu:</strong> {v.stressAndEmphasis}
        </p>
        <p className="text-[10px]" style={{ color: colors.textSecondary }}>
          <strong>İntonasyon:</strong> {v.intonation}
        </p>
        <p className="text-[10px]" style={{ color: colors.textMuted }}>
          {v.voiceQualityNotes}
        </p>
      </SectionCard>

      <div className="grid grid-cols-2 gap-2">
        <SectionCard design={design} title="Güçlü Yönler" icon={<ThumbsUp className="w-4 h-4" />}>
          <ul className="space-y-1">
            {d.strengths.map((s) => (
              <li key={s} className="text-[10px] flex gap-1.5" style={{ color: colors.textSecondary }}>
                <span style={{ color: colors.primary }}>+</span> {s}
              </li>
            ))}
          </ul>
        </SectionCard>
        <SectionCard design={design} title="Gelişim Alanları" icon={<ThumbsDown className="w-4 h-4" />}>
          <ul className="space-y-1">
            {d.weaknesses.map((w) => (
              <li key={w} className="text-[10px] flex gap-1.5" style={{ color: colors.textSecondary }}>
                <span style={{ color: colors.stopButton }}>−</span> {w}
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <SectionCard design={design} title="Beceri Detayları" icon={<Sparkles className="w-4 h-4" />}>
        <div className="space-y-2">
          {(Object.entries(d.skillNotes) as [string, string][]).map(([key, note]) => (
            <div key={key}>
              <p className="text-[10px] font-semibold capitalize" style={{ color: colors.textPrimary }}>
                {key === "pronunciation" ? "Telaffuz" : key === "grammar" ? "Gramer" : key === "vocabulary" ? "Kelime" : "Akıcılık"}
                <span className="ml-1 font-normal" style={{ color: colors.primary }}>
                  ({result.scores[key as keyof typeof result.scores]}%)
                </span>
              </p>
              <p className="text-[10px] leading-relaxed" style={{ color: colors.textSecondary }}>{note}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard design={design} title="Önerilen Kaynaklar" icon={<BookOpen className="w-4 h-4" />}>
        <div className="space-y-2">
          {d.resources.map((r) => {
            const Icon = RESOURCE_ICONS[r.type];
            return (
              <a
                key={`${r.type}-${r.title}`}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-2 rounded-xl p-2 transition-opacity hover:opacity-80"
                style={{ background: `${colors.primary}11` }}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" style={{ color: colors.primary }} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[10px] font-semibold truncate" style={{ color: colors.textPrimary }}>
                      {r.title}
                    </p>
                    <ExternalLink className="w-3 h-3 shrink-0" style={{ color: colors.textMuted }} />
                  </div>
                  <p className="text-[10px]" style={{ color: colors.textMuted }}>
                    {RESOURCE_LABELS[r.type]} · {r.authorOrChannel} · {r.level}
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: colors.textSecondary }}>{r.reason}</p>
                </div>
              </a>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard design={design} title="Haftalık Plan" icon={<Calendar className="w-4 h-4" />}>
        <ul className="space-y-1">
          {d.weeklyPlan.map((day) => (
            <li key={day} className="text-[10px]" style={{ color: colors.textSecondary }}>{day}</li>
          ))}
        </ul>
        <p className="text-[10px] font-medium pt-1" style={{ color: colors.primary }}>
          Sonraki hedef: {d.nextMilestone}
        </p>
      </SectionCard>
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  colors,
}: {
  label: string;
  value: string;
  sub: string;
  colors: AppDesignConfig["colors"];
}) {
  return (
    <div className="rounded-lg p-2" style={{ background: `${colors.primary}0d` }}>
      <p style={{ color: colors.textMuted }}>{label}</p>
      <p className="font-semibold truncate" style={{ color: colors.textPrimary }}>{value}</p>
      <p className="truncate" style={{ color: colors.textSecondary }}>{sub}</p>
    </div>
  );
}
