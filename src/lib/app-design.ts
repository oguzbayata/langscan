export type AppDesignConfig = {
  brand: {
    appName: string;
  };
  copy: {
    idleTitle: string;
    idleSubtitle: string;
    recordingLabel: string;
    levelLabel: string;
    levelDescription: string;
    newAnalysisLabel: string;
  };
  colors: {
    backgroundStart: string;
    backgroundMid: string;
    backgroundEnd: string;
    primary: string;
    secondary: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    glowPrimary: string;
    glowSecondary: string;
    stopButton: string;
    frameBackground: string;
    frameBorder: string;
    cardBackground: string;
    cardBorder: string;
  };
  layout: {
    frameMaxWidth: number;
    frameHeight: number;
    frameRadius: number;
    micButtonSize: number;
    stopButtonSize: number;
  };
  chart: {
    radarStroke: string;
    radarFillStart: string;
    radarFillEnd: string;
    gridColor: string;
    labelColor: string;
  };
};

export const DEFAULT_APP_DESIGN: AppDesignConfig = {
  brand: {
    appName: "LingoScan",
  },
  copy: {
    idleTitle: "Tap to Speak",
    idleSubtitle: "We'll analyze your accent, fluency & grammar",
    recordingLabel: "Listening...",
    levelLabel: "Your Level",
    levelDescription: "Upper Intermediate",
    newAnalysisLabel: "New Analysis",
  },
  colors: {
    backgroundStart: "#e6f7f5",
    backgroundMid: "#dbeafe",
    backgroundEnd: "#e0f2fe",
    primary: "#2dd4bf",
    secondary: "#0ea5e9",
    textPrimary: "#1e293b",
    textSecondary: "#64748b",
    textMuted: "#94a3b8",
    glowPrimary: "rgba(94, 234, 212, 0.3)",
    glowSecondary: "rgba(125, 211, 252, 0.3)",
    stopButton: "#f43f5e",
    frameBackground: "rgba(255, 255, 255, 0.4)",
    frameBorder: "rgba(255, 255, 255, 0.6)",
    cardBackground: "rgba(255, 255, 255, 0.7)",
    cardBorder: "#ffffff",
  },
  layout: {
    frameMaxWidth: 384,
    frameHeight: 720,
    frameRadius: 40,
    micButtonSize: 160,
    stopButtonSize: 96,
  },
  chart: {
    radarStroke: "#0ea5e9",
    radarFillStart: "#2dd4bf",
    radarFillEnd: "#0ea5e9",
    gridColor: "#cbd5e1",
    labelColor: "#475569",
  },
};

const STORAGE_KEY = "lingoscan-app-design";

export function loadAppDesign(): AppDesignConfig {
  if (typeof window === "undefined") return DEFAULT_APP_DESIGN;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_DESIGN;
    return deepMerge(DEFAULT_APP_DESIGN, JSON.parse(raw) as Partial<AppDesignConfig>);
  } catch {
    return DEFAULT_APP_DESIGN;
  }
}

export function saveAppDesign(design: AppDesignConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
  applyAppDesignToDocument(design);
}

export function resetAppDesign(): AppDesignConfig {
  if (typeof window !== "undefined") {
    localStorage.removeItem(STORAGE_KEY);
    applyAppDesignToDocument(DEFAULT_APP_DESIGN);
  }
  return DEFAULT_APP_DESIGN;
}

export function applyAppDesignToDocument(design: AppDesignConfig): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const { colors, layout, chart } = design;

  root.style.setProperty("--ls-bg-start", colors.backgroundStart);
  root.style.setProperty("--ls-bg-mid", colors.backgroundMid);
  root.style.setProperty("--ls-bg-end", colors.backgroundEnd);
  root.style.setProperty("--ls-primary", colors.primary);
  root.style.setProperty("--ls-secondary", colors.secondary);
  root.style.setProperty("--ls-text-primary", colors.textPrimary);
  root.style.setProperty("--ls-text-secondary", colors.textSecondary);
  root.style.setProperty("--ls-text-muted", colors.textMuted);
  root.style.setProperty("--ls-glow-primary", colors.glowPrimary);
  root.style.setProperty("--ls-glow-secondary", colors.glowSecondary);
  root.style.setProperty("--ls-stop", colors.stopButton);
  root.style.setProperty("--ls-frame-bg", colors.frameBackground);
  root.style.setProperty("--ls-frame-border", colors.frameBorder);
  root.style.setProperty("--ls-card-bg", colors.cardBackground);
  root.style.setProperty("--ls-card-border", colors.cardBorder);
  root.style.setProperty("--ls-frame-max-w", `${layout.frameMaxWidth}px`);
  root.style.setProperty("--ls-frame-h", `${layout.frameHeight}px`);
  root.style.setProperty("--ls-frame-radius", `${layout.frameRadius}px`);
  root.style.setProperty("--ls-mic-size", `${layout.micButtonSize}px`);
  root.style.setProperty("--ls-stop-size", `${layout.stopButtonSize}px`);
  root.style.setProperty("--ls-radar-stroke", chart.radarStroke);
  root.style.setProperty("--ls-radar-fill-start", chart.radarFillStart);
  root.style.setProperty("--ls-radar-fill-end", chart.radarFillEnd);
  root.style.setProperty("--ls-chart-grid", chart.gridColor);
  root.style.setProperty("--ls-chart-label", chart.labelColor);
}

function deepMerge<T extends object>(base: T, patch: Partial<T>): T {
  const result = { ...base };
  for (const key of Object.keys(patch) as (keyof T)[]) {
    const val = patch[key];
    if (val && typeof val === "object" && !Array.isArray(val)) {
      result[key] = deepMerge(base[key] as object, val as object) as T[keyof T];
    } else if (val !== undefined) {
      result[key] = val as T[keyof T];
    }
  }
  return result;
}

export type DesignFieldLink = {
  id: string;
  label: string;
  path: string;
  preview: string;
  description: string;
};

export const DESIGN_FIELD_LINKS: DesignFieldLink[] = [
  { id: "brand.appName", label: "Uygulama Adı", path: "brand.appName", preview: "/?preview=idle", description: "Üst başlık logosu" },
  { id: "copy.idleTitle", label: "Ana Başlık", path: "copy.idleTitle", preview: "/?preview=idle", description: "Mikrofon ekranı başlığı" },
  { id: "copy.idleSubtitle", label: "Alt Metin", path: "copy.idleSubtitle", preview: "/?preview=idle", description: "Mikrofon ekranı açıklaması" },
  { id: "copy.recordingLabel", label: "Kayıt Metni", path: "copy.recordingLabel", preview: "/?preview=recording", description: "Dinleme ekranı etiketi" },
  { id: "copy.levelLabel", label: "Seviye Etiketi", path: "copy.levelLabel", preview: "/?preview=results", description: "Sonuç kartı üst etiket" },
  { id: "copy.levelDescription", label: "Seviye Açıklaması", path: "copy.levelDescription", preview: "/?preview=results", description: "CEFR alt açıklama" },
  { id: "copy.newAnalysisLabel", label: "Yeniden Başla", path: "copy.newAnalysisLabel", preview: "/?preview=results", description: "Sonuç ekranı butonu" },
  { id: "colors.backgroundStart", label: "Arka Plan (Başlangıç)", path: "colors.backgroundStart", preview: "/?preview=idle", description: "Sayfa gradient — sol üst" },
  { id: "colors.backgroundMid", label: "Arka Plan (Orta)", path: "colors.backgroundMid", preview: "/?preview=idle", description: "Sayfa gradient — orta" },
  { id: "colors.backgroundEnd", label: "Arka Plan (Bitiş)", path: "colors.backgroundEnd", preview: "/?preview=idle", description: "Sayfa gradient — sağ alt" },
  { id: "colors.primary", label: "Ana Renk", path: "colors.primary", preview: "/?preview=idle", description: "Mikrofon, ikonlar, butonlar" },
  { id: "colors.secondary", label: "İkincil Renk", path: "colors.secondary", preview: "/?preview=idle", description: "Gradient bitiş, grafik vurgu" },
  { id: "colors.glowPrimary", label: "Glow (Ana)", path: "colors.glowPrimary", preview: "/?preview=idle", description: "Telefon çerçevesi ambient ışık" },
  { id: "colors.glowSecondary", label: "Glow (İkincil)", path: "colors.glowSecondary", preview: "/?preview=idle", description: "Telefon çerçevesi ambient ışık" },
  { id: "colors.frameBackground", label: "Çerçeve Arka Plan", path: "colors.frameBackground", preview: "/?preview=idle", description: "Telefon mockup cam efekti" },
  { id: "colors.frameBorder", label: "Çerçeve Kenarlık", path: "colors.frameBorder", preview: "/?preview=idle", description: "Telefon mockup border" },
  { id: "colors.stopButton", label: "Durdur Butonu", path: "colors.stopButton", preview: "/?preview=recording", description: "Kayıt durdurma ikonu rengi" },
  { id: "colors.textPrimary", label: "Metin (Ana)", path: "colors.textPrimary", preview: "/?preview=idle", description: "Başlıklar ve vurgulu metin" },
  { id: "colors.textSecondary", label: "Metin (İkincil)", path: "colors.textSecondary", preview: "/?preview=idle", description: "Alt başlıklar" },
  { id: "colors.textMuted", label: "Metin (Soluk)", path: "colors.textMuted", preview: "/?preview=idle", description: "Durum etiketi, yardımcı metin" },
  { id: "colors.cardBackground", label: "Kart Arka Plan", path: "colors.cardBackground", preview: "/?preview=results", description: "Sonuç kartı ve skill kutuları" },
  { id: "layout.frameMaxWidth", label: "Çerçeve Genişliği", path: "layout.frameMaxWidth", preview: "/?preview=idle", description: "Telefon mockup max-width (px)" },
  { id: "layout.frameHeight", label: "Çerçeve Yüksekliği", path: "layout.frameHeight", preview: "/?preview=idle", description: "Telefon mockup yüksekliği (px)" },
  { id: "layout.frameRadius", label: "Çerçeve Radius", path: "layout.frameRadius", preview: "/?preview=idle", description: "Köşe yuvarlaklığı (px)" },
  { id: "layout.micButtonSize", label: "Mikrofon Boyutu", path: "layout.micButtonSize", preview: "/?preview=idle", description: "Ana kayıt butonu (px)" },
  { id: "layout.stopButtonSize", label: "Durdur Boyutu", path: "layout.stopButtonSize", preview: "/?preview=recording", description: "Stop butonu (px)" },
  { id: "chart.radarStroke", label: "Radar Çizgi", path: "chart.radarStroke", preview: "/?preview=results", description: "Radar chart stroke rengi" },
  { id: "chart.radarFillStart", label: "Radar Dolgu (Başlangıç)", path: "chart.radarFillStart", preview: "/?preview=results", description: "Radar gradient başlangıç" },
  { id: "chart.radarFillEnd", label: "Radar Dolgu (Bitiş)", path: "chart.radarFillEnd", preview: "/?preview=results", description: "Radar gradient bitiş" },
  { id: "chart.gridColor", label: "Grafik Grid", path: "chart.gridColor", preview: "/?preview=results", description: "Radar polar grid rengi" },
  { id: "chart.labelColor", label: "Grafik Etiket", path: "chart.labelColor", preview: "/?preview=results", description: "Skill etiketleri rengi" },
];

export function getDesignValue(design: AppDesignConfig, path: string): string | number {
  const parts = path.split(".");
  let current: unknown = design;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return "";
    }
  }
  return current as string | number;
}

export function setDesignValue(
  design: AppDesignConfig,
  path: string,
  value: string | number,
): AppDesignConfig {
  const parts = path.split(".");
  const clone = JSON.parse(JSON.stringify(design)) as AppDesignConfig;
  let current: Record<string, unknown> = clone as unknown as Record<string, unknown>;
  for (let i = 0; i < parts.length - 1; i++) {
    current = current[parts[i]!] as Record<string, unknown>;
  }
  const last = parts[parts.length - 1]!;
  if (typeof current[last] === "number") {
    current[last] = Number(value);
  } else {
    current[last] = value;
  }
  return clone;
}

export function isColorPath(path: string): boolean {
  return path.startsWith("colors.") || path.startsWith("chart.");
}

export function isNumberPath(path: string): boolean {
  return path.startsWith("layout.");
}
