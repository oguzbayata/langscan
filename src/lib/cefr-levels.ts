import type { CefrLevel } from "@/lib/analysis-types";

export type CefrLevelInfo = {
  level: CefrLevel;
  nameTr: string;
  nameEn: string;
  scoreMin: number;
  scoreMax: number;
  summary: string;
};

export const CEFR_LEVELS: CefrLevelInfo[] = [
  {
    level: "A1",
    nameTr: "Başlangıç",
    nameEn: "Beginner",
    scoreMin: 0,
    scoreMax: 35,
    summary: "Temel kelimeler, çok kısa ifadeler, sık duraklama",
  },
  {
    level: "A2",
    nameTr: "Temel",
    nameEn: "Elementary",
    scoreMin: 36,
    scoreMax: 45,
    summary: "Günlük basit cümleler, sınırlı kelime, anlaşılır konuşma",
  },
  {
    level: "B1",
    nameTr: "Orta",
    nameEn: "Intermediate",
    scoreMin: 46,
    scoreMax: 58,
    summary: "Tanıdık konularda bağlı konuşma, orta kelime dağarcığı",
  },
  {
    level: "B2",
    nameTr: "Orta-İleri",
    nameEn: "Upper Intermediate",
    scoreMin: 59,
    scoreMax: 72,
    summary: "Akıcı tartışma, karmaşık cümleler, iyi gramer çeşitliliği",
  },
  {
    level: "C1",
    nameTr: "İleri",
    nameEn: "Advanced",
    scoreMin: 73,
    scoreMax: 85,
    summary: "Esnek ve doğal dil, nüans, az hata",
  },
  {
    level: "C2",
    nameTr: "Ustalık",
    nameEn: "Proficiency",
    scoreMin: 86,
    scoreMax: 100,
    summary: "Anadil seviyesine yakın akıcılık ve doğruluk",
  },
];

export function getCefrInfo(level: CefrLevel): CefrLevelInfo {
  return CEFR_LEVELS.find((l) => l.level === level) ?? CEFR_LEVELS[2]!;
}

export function getCefrDescription(level: CefrLevel): string {
  const info = getCefrInfo(level);
  return `${info.nameEn} (${info.nameTr})`;
}

export function averageScoreToCefr(avg: number): CefrLevel {
  const clamped = Math.max(0, Math.min(100, Math.round(avg)));
  for (const info of CEFR_LEVELS) {
    if (clamped >= info.scoreMin && clamped <= info.scoreMax) return info.level;
  }
  return clamped >= 86 ? "C2" : "A1";
}

export function cefrLevelIndex(level: CefrLevel): number {
  return CEFR_LEVELS.findIndex((l) => l.level === level);
}

export function buildTranscriptStats(transcript: string): {
  wordCount: number;
  sentenceCount: number;
  uniqueWordRatio: number;
} {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const sentences = transcript.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const sentenceCount = Math.max(1, sentences.length);
  const unique = new Set(words.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")));
  const uniqueWordRatio = wordCount > 0 ? Math.round((unique.size / wordCount) * 100) / 100 : 0;
  return { wordCount, sentenceCount, uniqueWordRatio };
}

export function buildCefrCalibrationHint(transcript: string, durationSec: number): string {
  const { wordCount, sentenceCount, uniqueWordRatio } = buildTranscriptStats(transcript);
  const wpm = durationSec > 0 ? Math.round((wordCount / durationSec) * 60) : 0;

  const lines = [
    "CEFR SCALE (use the FULL range A1–C2, do NOT default to B1):",
    ...CEFR_LEVELS.map(
      (l) =>
        `- ${l.level} (${l.nameTr}/${l.nameEn}): scores ${l.scoreMin}-${l.scoreMax} — ${l.summary}`,
    ),
    "",
    "Score-to-level rule: average of pronunciation+grammar+vocabulary+fluency → cefrLevel MUST match the band above.",
    `Transcript: ${wordCount} words, ${sentenceCount} sentences, ${wpm} wpm, unique-word ratio ${uniqueWordRatio}.`,
  ];

  if (wordCount < 12) {
    lines.push("Very short transcript → likely A1 or A2 only; confidence should be ≤0.55.");
  } else if (wordCount < 25) {
    lines.push("Short transcript → unlikely above B1 unless speech is clearly advanced; confidence ≤0.65.");
  } else if (wordCount >= 60) {
    lines.push("Long enough transcript → you MAY assign B2, C1, or C2 if language complexity supports it.");
  }

  return lines.join("\n");
}

export function calibrateCefrLevels<T extends {
  cefrLevel: CefrLevel;
  cefrDescription: string;
  primaryCode: string;
  primaryLanguage: string;
  confidence: number;
  scores: { pronunciation: number; grammar: number; vocabulary: number; fluency: number };
  languages: { code: string; language: string; cefrLevel: CefrLevel; cefrDescription: string }[];
}>(assessment: T, transcript: string): T {
  const avg =
    (assessment.scores.pronunciation +
      assessment.scores.grammar +
      assessment.scores.vocabulary +
      assessment.scores.fluency) /
    4;
  const fromScores = averageScoreToCefr(avg);
  const modelIdx = cefrLevelIndex(assessment.cefrLevel);
  const scoreIdx = cefrLevelIndex(fromScores);

  let finalLevel = assessment.cefrLevel;
  if (Math.abs(modelIdx - scoreIdx) >= 2) {
    finalLevel = fromScores;
  } else if (modelIdx !== scoreIdx) {
    const info = getCefrInfo(fromScores);
    const mid = (info.scoreMin + info.scoreMax) / 2;
    finalLevel = avg >= mid ? fromScores : assessment.cefrLevel;
  }

  assessment.cefrLevel = finalLevel;
  assessment.cefrDescription = getCefrDescription(finalLevel);

  for (const lang of assessment.languages) {
    if (lang.code === assessment.primaryCode || lang.language === assessment.primaryLanguage) {
      lang.cefrLevel = finalLevel;
      lang.cefrDescription = getCefrDescription(finalLevel);
    }
  }

  const { wordCount } = buildTranscriptStats(transcript);
  if (wordCount < 12 && cefrLevelIndex(finalLevel) > cefrLevelIndex("A2")) {
    assessment.cefrLevel = "A2";
    assessment.cefrDescription = getCefrDescription("A2");
    assessment.confidence = Math.min(assessment.confidence, 0.5);
  }

  return assessment;
}
