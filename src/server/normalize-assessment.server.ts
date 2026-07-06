import type { CefrLevel, LearningResource } from "@/lib/analysis-types";

const CEFR_LEVELS = new Set<CefrLevel>(["A1", "A2", "B1", "B2", "C1", "C2"]);

const RESOURCE_TYPES = new Set<LearningResource["type"]>([
  "book",
  "course",
  "youtube",
  "podcast",
  "app",
]);

const RESOURCE_TYPE_ALIASES: Record<string, LearningResource["type"]> = {
  book: "book",
  kitap: "book",
  books: "book",
  course: "course",
  kurs: "course",
  "eğitim": "course",
  egitim: "course",
  "eğitim seti": "course",
  "egitim seti": "course",
  youtube: "youtube",
  video: "youtube",
  "youtube kanalı": "youtube",
  "youtube kanali": "youtube",
  podcast: "podcast",
  app: "app",
  uygulama: "app",
  application: "app",
  mobile: "app",
};

const ISSUE_TYPES = new Set([
  "pronunciation",
  "grammar",
  "vocabulary",
  "fluency",
  "mixed_language",
]);

const ISSUE_TYPE_ALIASES: Record<string, string> = {
  pronunciation: "pronunciation",
  telaffuz: "pronunciation",
  grammar: "grammar",
  gramer: "grammar",
  vocabulary: "vocabulary",
  kelime: "vocabulary",
  "kelime bilgisi": "vocabulary",
  fluency: "fluency",
  akıcılık: "fluency",
  akicilik: "fluency",
  mixed_language: "mixed_language",
  "mixed language": "mixed_language",
  "karışık dil": "mixed_language",
  "karisik dil": "mixed_language",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace(",", "."));
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function toBool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const lower = value.toLowerCase().trim();
    if (lower === "true" || lower === "evet" || lower === "1") return true;
    if (lower === "false" || lower === "hayır" || lower === "hayir" || lower === "0") return false;
  }
  if (typeof value === "number") return value !== 0;
  return fallback;
}

function toString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value.trim();
  if (value == null) return fallback;
  return String(value).trim();
}

function normalizeCefrLevel(value: unknown, fallback: CefrLevel = "B1"): CefrLevel {
  const raw = toString(value, fallback).toUpperCase();
  if (CEFR_LEVELS.has(raw as CefrLevel)) return raw as CefrLevel;
  const match = raw.match(/\b(A1|A2|B1|B2|C1|C2)\b/);
  if (match?.[1] && CEFR_LEVELS.has(match[1] as CefrLevel)) {
    return match[1] as CefrLevel;
  }
  return fallback;
}

function normalizeConfidence(value: unknown): number {
  let n = toNumber(value, 0.5);
  if (n > 1) n = n / 100;
  return clamp(n, 0, 1);
}

function normalizeScore(value: unknown, fallback = 50): number {
  return Math.round(clamp(toNumber(value, fallback), 0, 100));
}

export function normalizeResourceType(value: unknown): LearningResource["type"] {
  const key = toString(value).toLowerCase();
  if (RESOURCE_TYPES.has(key as LearningResource["type"])) {
    return key as LearningResource["type"];
  }
  return RESOURCE_TYPE_ALIASES[key] ?? "book";
}

function normalizeIssueType(value: unknown): string | null | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  const key = toString(value).toLowerCase();
  if (ISSUE_TYPES.has(key)) return key;
  return ISSUE_TYPE_ALIASES[key] ?? null;
}

function normalizeUrl(value: unknown): string {
  let url = toString(value);
  if (url.length < 4 || url === "N/A" || url === "n/a" || url === "-") {
    return "https://example.com/resource";
  }
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url.replace(/^\/+/, "")}`;
  }
  return url;
}

function padArray<T>(items: T[], min: number, filler: (index: number) => T): T[] {
  const result = [...items];
  while (result.length < min) result.push(filler(result.length));
  return result;
}

function wordsFromText(text: string): Record<string, unknown>[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [{ text: "—", isCorrect: true }];
  return tokens.map((token) => ({ text: token, isCorrect: true }));
}

function normalizeWords(words: unknown, sentenceText: string): Record<string, unknown>[] {
  if (Array.isArray(words) && words.length > 0) {
    const normalized = words
      .map((word) => {
        if (!isRecord(word)) {
          const text = toString(word, "—");
          return text ? { text, isCorrect: true } : null;
        }
        const text = toString(word.text, "");
        if (!text) return null;
        return {
          ...word,
          text,
          isCorrect: toBool(word.isCorrect, true),
          issueType: normalizeIssueType(word.issueType),
        };
      })
      .filter((w): w is Record<string, unknown> => w != null);
    if (normalized.length > 0) return normalized;
  }
  return wordsFromText(sentenceText);
}

function normalizeTranscriptBreakdown(
  breakdown: unknown,
  transcript: string,
): Record<string, unknown> {
  if (!isRecord(breakdown) || !Array.isArray(breakdown.sentences) || breakdown.sentences.length === 0) {
    return buildFallbackBreakdown(transcript);
  }

  const sentences = breakdown.sentences
    .map((sentence) => {
      if (!isRecord(sentence)) return null;
      const text = toString(sentence.text, "");
      if (!text) return null;
      const words = normalizeWords(sentence.words, text);
      return {
        text,
        hasErrors: toBool(sentence.hasErrors, false),
        analysis: toString(sentence.analysis, "Cümle analizi."),
        words,
      };
    })
    .filter((s): s is Record<string, unknown> => s != null);

  if (sentences.length === 0) {
    return buildFallbackBreakdown(transcript);
  }

  let errorCount = 0;
  let wordCount = 0;
  for (const sentence of sentences) {
    const words = sentence.words as Record<string, unknown>[];
    wordCount += words.length;
    errorCount += words.filter((w) => !toBool(w.isCorrect, true)).length;
  }

  return {
    sentences,
    errorCount: Math.max(0, Math.round(toNumber(breakdown.errorCount, errorCount))),
    wordCount: Math.max(wordCount, Math.round(toNumber(breakdown.wordCount, wordCount))),
  };
}

function buildFallbackBreakdown(transcript: string): Record<string, unknown> {
  const parts = transcript
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const sentences = (parts.length > 0 ? parts : [transcript || "(boş)"]).map((text) => ({
    text,
    hasErrors: false,
    analysis: "Detaylı kelime analizi üretilemedi.",
    words: wordsFromText(text),
  }));

  const wordCount = sentences.reduce(
    (sum, s) => sum + (s.words as Record<string, unknown>[]).length,
    0,
  );

  return { sentences, errorCount: 0, wordCount };
}

function normalizeResources(resources: unknown): Record<string, unknown>[] {
  const items = Array.isArray(resources) ? resources : [];
  const normalized = items
    .map((item, index) => {
      if (!isRecord(item)) return null;
      return {
        title: toString(item.title, `Kaynak ${index + 1}`),
        authorOrChannel: toString(item.authorOrChannel, "—"),
        type: normalizeResourceType(item.type),
        level: toString(item.level, "B1"),
        reason: toString(item.reason, "Seviyenize uygun öneri."),
        url: normalizeUrl(item.url),
      };
    })
    .filter((r): r is Record<string, unknown> => r != null);

  return padArray(normalized, 3, (index) => ({
    title: `Önerilen kaynak ${index + 1}`,
    authorOrChannel: "—",
    type: "book" as const,
    level: "B1",
    reason: "Seviyenize uygun genel kaynak.",
    url: "https://example.com/resource",
  }));
}

function normalizeVoiceProfile(profile: unknown): Record<string, unknown> {
  const p = isRecord(profile) ? profile : {};
  return {
    speechRateWpm: Math.max(0, Math.round(toNumber(p.speechRateWpm, 0))),
    speechRateLabel: toString(p.speechRateLabel, "normal"),
    tone: toString(p.tone, "Nötr ton."),
    toneScore: normalizeScore(p.toneScore, 70),
    voiceQualityScore: normalizeScore(p.voiceQualityScore, 70),
    voiceQualityNotes: toString(p.voiceQualityNotes, "Ses kalitesi değerlendirildi."),
    perceivedGender: toString(p.perceivedGender, "belirsiz"),
    genderConfidence: normalizeConfidence(p.genderConfidence),
    accent: toString(p.accent, "Belirsiz aksan"),
    accentNotes: toString(p.accentNotes, "Aksan notu yok."),
    stressAndEmphasis: toString(p.stressAndEmphasis, "Vurgu analizi yapılamadı."),
    intonation: toString(p.intonation, "Tonlama analizi yapılamadı."),
    clarityScore: normalizeScore(p.clarityScore, 70),
    pausePattern: toString(p.pausePattern, "Duraklama analizi yapılamadı."),
    energyLevel: toString(p.energyLevel, "orta"),
  };
}

function normalizeLanguages(
  languages: unknown,
  primaryLanguage: string,
  primaryCode: string,
  cefrLevel: CefrLevel,
  cefrDescription: string,
): Record<string, unknown>[] {
  const items = Array.isArray(languages) ? languages : [];
  const normalized = items
    .map((item) => {
      if (!isRecord(item)) return null;
      return {
        language: toString(item.language, primaryLanguage),
        code: toString(item.code, primaryCode).toLowerCase().slice(0, 5),
        sharePercent: clamp(Math.round(toNumber(item.sharePercent, 100)), 0, 100),
        cefrLevel: normalizeCefrLevel(item.cefrLevel, cefrLevel),
        cefrDescription: toString(item.cefrDescription, cefrDescription),
      };
    })
    .filter((l): l is Record<string, unknown> => l != null);

  if (normalized.length === 0) {
    return [
      {
        language: primaryLanguage,
        code: primaryCode,
        sharePercent: 100,
        cefrLevel,
        cefrDescription,
      },
    ];
  }
  return normalized;
}

function normalizeStringArray(value: unknown, min: number, filler: (i: number) => string): string[] {
  const items = Array.isArray(value)
    ? value.map((v) => toString(v)).filter(Boolean)
    : [];
  return padArray(items, min, filler);
}

/** Coerce and repair GPT output before Zod validation. */
export function normalizeAssessmentPayload(
  raw: Record<string, unknown>,
  transcript = "",
): Record<string, unknown> {
  const clone = structuredClone(raw);

  const cefrLevel = normalizeCefrLevel(clone.cefrLevel);
  const cefrDescription = toString(clone.cefrDescription, "Orta seviye");
  const primaryLanguage = toString(clone.primaryLanguage, "Bilinmiyor");
  const primaryCode = toString(clone.primaryCode, "und").toLowerCase().slice(0, 5);

  clone.primaryLanguage = primaryLanguage;
  clone.primaryCode = primaryCode;
  clone.isMixed = toBool(clone.isMixed, false);
  clone.mixSummary = toString(clone.mixSummary, "Dil analizi tamamlandı.");
  clone.cefrLevel = cefrLevel;
  clone.cefrDescription = cefrDescription;
  clone.confidence = normalizeConfidence(clone.confidence);
  clone.feedback = toString(clone.feedback, "Konuşmanız değerlendirildi.");
  clone.executiveSummary = toString(clone.executiveSummary, "Genel performans özeti.");
  clone.nextMilestone = toString(clone.nextMilestone, "Bir sonraki CEFR seviyesine ulaşmak için düzenli pratik yapın.");
  clone.investorNote = toString(clone.investorNote, "Düzenli pratik ile hızlı ilerleme mümkün.");

  if (isRecord(clone.scores)) {
    clone.scores = {
      pronunciation: normalizeScore(clone.scores.pronunciation),
      grammar: normalizeScore(clone.scores.grammar),
      vocabulary: normalizeScore(clone.scores.vocabulary),
      fluency: normalizeScore(clone.scores.fluency),
    };
  } else {
    clone.scores = { pronunciation: 50, grammar: 50, vocabulary: 50, fluency: 50 };
  }

  clone.languages = normalizeLanguages(
    clone.languages,
    primaryLanguage,
    primaryCode,
    cefrLevel,
    cefrDescription,
  );

  clone.voiceProfile = normalizeVoiceProfile(clone.voiceProfile);

  if (isRecord(clone.skillNotes)) {
    clone.skillNotes = {
      pronunciation: toString(clone.skillNotes.pronunciation, "Telaffuz değerlendirildi."),
      grammar: toString(clone.skillNotes.grammar, "Gramer değerlendirildi."),
      vocabulary: toString(clone.skillNotes.vocabulary, "Kelime dağarcığı değerlendirildi."),
      fluency: toString(clone.skillNotes.fluency, "Akıcılık değerlendirildi."),
    };
  } else {
    clone.skillNotes = {
      pronunciation: "Telaffuz değerlendirildi.",
      grammar: "Gramer değerlendirildi.",
      vocabulary: "Kelime dağarcığı değerlendirildi.",
      fluency: "Akıcılık değerlendirildi.",
    };
  }

  clone.strengths = normalizeStringArray(clone.strengths, 2, (i) => `Güçlü yön ${i + 1}`);
  clone.weaknesses = normalizeStringArray(clone.weaknesses, 2, (i) => `Gelişim alanı ${i + 1}`);
  clone.weeklyPlan = normalizeStringArray(clone.weeklyPlan, 3, (i) => `Gün ${i + 1}: 15 dakika pratik yapın.`);
  clone.resources = normalizeResources(clone.resources);
  clone.transcriptBreakdown = normalizeTranscriptBreakdown(clone.transcriptBreakdown, transcript);

  return clone;
}
