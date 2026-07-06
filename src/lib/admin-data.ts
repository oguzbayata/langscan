export type DailyAssessment = { date: string; count: number };
export type CefrDistribution = { level: string; count: number };
export type FunnelStage = { stage: string; users: number; rate: number };

export type CalibrationMetrics = {
  humanAgreement: number | null;
  withinOneLevel: number | null;
  turkishAccentPcc: number | null;
  globalBaselinePcc: number | null;
  datasetSize: number;
  annotatedHours: number;
  lastCalibration: string | null;
  modelsActive: string[];
};

export const dailyAssessments: DailyAssessment[] = [];
export const cefrDistribution: CefrDistribution[] = [];
export const funnelData: FunnelStage[] = [];

export const calibrationMetrics: CalibrationMetrics = {
  humanAgreement: null,
  withinOneLevel: null,
  turkishAccentPcc: null,
  globalBaselinePcc: null,
  datasetSize: 0,
  annotatedHours: 0,
  lastCalibration: null,
  modelsActive: [],
};

export function formatPercent(value: number | null, decimals = 1): string {
  if (value === null) return "—";
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatMetric(value: number | null): string {
  if (value === null) return "—";
  return value.toLocaleString("tr-TR");
}
