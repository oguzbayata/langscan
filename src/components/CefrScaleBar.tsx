import { CEFR_LEVELS } from "@/lib/cefr-levels";
import type { CefrLevel } from "@/lib/analysis-types";
import type { AppDesignConfig } from "@/lib/app-design";

export function CefrScaleBar({
  design,
  activeLevel,
}: {
  design: AppDesignConfig;
  activeLevel: CefrLevel;
}) {
  const { colors } = design;

  return (
    <div
      className="w-full rounded-2xl px-3 py-2.5"
      style={{ background: colors.cardBackground, border: `1px solid ${colors.cardBorder}` }}
    >
      <p className="text-[10px] font-medium mb-2" style={{ color: colors.textMuted }}>
        CEFR Skalası (A1 → C2)
      </p>
      <div className="grid grid-cols-6 gap-1">
        {CEFR_LEVELS.map((level) => {
          const active = level.level === activeLevel;
          return (
            <div
              key={level.level}
              className="rounded-lg px-1 py-1.5 text-center transition-all"
              style={{
                background: active ? `${colors.primary}22` : `${colors.primary}08`,
                border: active ? `2px solid ${colors.primary}` : `1px solid ${colors.cardBorder}`,
                transform: active ? "scale(1.05)" : undefined,
              }}
            >
              <p
                className="text-[11px] font-bold"
                style={{ color: active ? colors.primary : colors.textPrimary }}
              >
                {level.level}
              </p>
              <p className="text-[8px] leading-tight mt-0.5" style={{ color: colors.textMuted }}>
                {level.nameTr}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
