import OpenAI from "openai";
import { z } from "zod";
import type {
  AISettings,
  AnalysisResponse,
  AudioMetrics,
  CefrLevel,
  DetailedAnalysis,
  LanguageAnalysis,
  StoredAssessment,
} from "@/lib/analysis-types";
import { computeSpeechRate } from "@/lib/speech-metrics";
import { buildCefrCalibrationHint, calibrateCefrLevels } from "@/lib/cefr-levels";
import {
  addAssessment,
  getAISettings,
} from "./assessment-store.server";
import { getOpenAIApiKey, isOpenAIConfigured } from "./env.server";
import { normalizeAssessmentPayload } from "./normalize-assessment.server";

const languageSegmentSchema = z.object({
  language: z.string(),
  code: z.string(),
  sharePercent: z.number().min(0).max(100),
  cefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
  cefrDescription: z.string(),
});

const voiceProfileSchema = z.object({
  speechRateWpm: z.number().min(0),
  speechRateLabel: z.string(),
  tone: z.string(),
  toneScore: z.number().min(0).max(100),
  voiceQualityScore: z.number().min(0).max(100),
  voiceQualityNotes: z.string(),
  perceivedGender: z.string(),
  genderConfidence: z.number().min(0).max(1),
  accent: z.string(),
  accentNotes: z.string(),
  stressAndEmphasis: z.string(),
  intonation: z.string(),
  clarityScore: z.number().min(0).max(100),
  pausePattern: z.string(),
  energyLevel: z.string(),
});

const transcriptWordSchema = z.object({
  text: z.string(),
  isCorrect: z.boolean(),
  issueType: z
    .enum(["pronunciation", "grammar", "vocabulary", "fluency", "mixed_language"])
    .nullable()
    .optional(),
  correction: z.string().optional(),
  note: z.string().optional(),
});

const transcriptSentenceSchema = z.object({
  text: z.string(),
  words: z.array(transcriptWordSchema).min(1),
  analysis: z.string(),
  hasErrors: z.boolean(),
});

const transcriptBreakdownSchema = z.object({
  sentences: z.array(transcriptSentenceSchema).min(1),
  errorCount: z.number().min(0),
  wordCount: z.number().min(0),
});

const resourceSchema = z.object({
  title: z.string(),
  authorOrChannel: z.string(),
  type: z.enum(["book", "course", "youtube", "podcast", "app"]),
  level: z.string(),
  reason: z.string(),
  url: z.string().min(4),
});

const assessmentSchema = z.object({
  primaryLanguage: z.string(),
  primaryCode: z.string(),
  isMixed: z.boolean(),
  mixSummary: z.string(),
  languages: z.array(languageSegmentSchema).min(1),
  cefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
  cefrDescription: z.string(),
  confidence: z.number().min(0).max(1),
  scores: z.object({
    pronunciation: z.number().min(0).max(100),
    grammar: z.number().min(0).max(100),
    vocabulary: z.number().min(0).max(100),
    fluency: z.number().min(0).max(100),
  }),
  feedback: z.string(),
  executiveSummary: z.string(),
  voiceProfile: voiceProfileSchema,
  strengths: z.array(z.string()).min(2),
  weaknesses: z.array(z.string()).min(2),
  skillNotes: z.object({
    pronunciation: z.string(),
    grammar: z.string(),
    vocabulary: z.string(),
    fluency: z.string(),
  }),
  transcriptBreakdown: transcriptBreakdownSchema,
  resources: z.array(resourceSchema).min(3),
  weeklyPlan: z.array(z.string()).min(3),
  nextMilestone: z.string(),
  investorNote: z.string(),
});

function getOpenAIClient(): OpenAI | null {
  const apiKey = getOpenAIApiKey();
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

export { isOpenAIConfigured };

function parseModelJson(content: string): Record<string, unknown> {
  const trimmed = content.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("No JSON object found");
  }
  return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
}

async function transcribeAudio(
  client: OpenAI,
  audioBuffer: Buffer,
  mimeType: string,
  settings: AISettings,
): Promise<{ text: string; detectedLanguage?: string }> {
  const ext = mimeType.includes("mp4") ? "mp4" : mimeType.includes("ogg") ? "ogg" : "webm";
  const file = new File([audioBuffer], `recording.${ext}`, { type: mimeType });

  const useAutoDetect = !settings.language || settings.language === "auto";

  const transcription = await client.audio.transcriptions.create({
    file,
    model: settings.whisperModel,
    response_format: "verbose_json",
    ...(useAutoDetect ? {} : { language: settings.language }),
  });

  const verbose = transcription as OpenAI.Audio.Transcriptions.Transcription & {
    language?: string;
  };

  return {
    text: verbose.text.trim(),
    detectedLanguage: verbose.language,
  };
}

function formatAudioMetricsHint(metrics?: AudioMetrics): string {
  if (!metrics || metrics.sampleCount === 0) return "";
  return `\nAudio metrics from recording:
- Average volume level: ${metrics.averageVolume}/128
- Peak volume: ${metrics.peakVolume}/128
- Silence ratio: ${Math.round(metrics.silenceRatio * 100)}%
- Samples collected: ${metrics.sampleCount}`;
}

async function assessTranscript(
  client: OpenAI,
  transcript: string,
  durationSec: number,
  whisperLanguage: string | undefined,
  settings: AISettings,
  audioMetrics?: AudioMetrics,
): Promise<z.infer<typeof assessmentSchema>> {
  const speechRateWpm = computeSpeechRate(transcript, durationSec);
  const cefrHint = buildCefrCalibrationHint(transcript, durationSec);
  const whisperHint = whisperLanguage
    ? `\nWhisper detected language code: ${whisperLanguage}`
    : "";
  const metricsHint = formatAudioMetricsHint(audioMetrics);

  const response = await client.chat.completions.create({
    model: settings.chatModel,
    temperature: 0.35,
    max_tokens: 6000,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: settings.systemPrompt },
      {
        role: "user",
        content: `Recording duration: ${durationSec} seconds
Computed speech rate: ${speechRateWpm} words per minute${whisperHint}${metricsHint}

${cefrHint}

Transcript:
${transcript || "(empty or unintelligible)"}`,
      },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error("Model returned empty response");

  let raw: Record<string, unknown>;
  try {
    raw = parseModelJson(content);
  } catch {
    throw new Error("Model returned invalid JSON");
  }

  if (!raw.transcriptBreakdown) {
    raw.transcriptBreakdown = fallbackTranscriptBreakdown(transcript);
  }

  const normalized = normalizeAssessmentPayload(raw, transcript);
  const parsed = assessmentSchema.safeParse(normalized);
  if (!parsed.success) {
    console.error("[assessTranscript] validation failed", parsed.error.issues.slice(0, 8));
    throw parsed.error;
  }
  const result = calibrateCefrLevels(parsed.data, transcript);

  if (speechRateWpm > 0 && result.voiceProfile.speechRateWpm === 0) {
    result.voiceProfile.speechRateWpm = speechRateWpm;
  }

  return result;
}

function buildLanguageAnalysis(
  assessment: z.infer<typeof assessmentSchema>,
  whisperDetected?: string,
): LanguageAnalysis {
  return {
    primaryLanguage: assessment.primaryLanguage,
    primaryCode: assessment.primaryCode,
    isMixed: assessment.isMixed,
    languages: assessment.languages,
    mixSummary: assessment.mixSummary,
    whisperDetected,
  };
}

function buildDetailedAnalysis(assessment: z.infer<typeof assessmentSchema>): DetailedAnalysis {
  return {
    executiveSummary: assessment.executiveSummary,
    voiceProfile: assessment.voiceProfile,
    strengths: assessment.strengths,
    weaknesses: assessment.weaknesses,
    skillNotes: assessment.skillNotes,
    transcriptBreakdown: assessment.transcriptBreakdown,
    resources: assessment.resources,
    weeklyPlan: assessment.weeklyPlan,
    nextMilestone: assessment.nextMilestone,
    investorNote: assessment.investorNote,
  };
}

function fallbackTranscriptBreakdown(transcript: string): z.infer<typeof transcriptBreakdownSchema> {
  const sentences = transcript
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const parts = sentences.length > 0 ? sentences : [transcript || "(boş)"];
  let wordCount = 0;

  const breakdown = parts.map((text) => {
    const tokens = text.split(/\s+/).filter(Boolean);
    wordCount += tokens.length;
    return {
      text,
      hasErrors: false,
      analysis: "Detaylı kelime analizi üretilemedi.",
      words: tokens.map((token) => ({ text: token, isCorrect: true })),
    };
  });

  return {
    sentences: breakdown,
    errorCount: 0,
    wordCount,
  };
}

export async function runSpeechAnalysis(input: {
  audioBase64: string;
  mimeType: string;
  durationSec: number;
  audioMetrics?: AudioMetrics;
}): Promise<AnalysisResponse> {
  const client = getOpenAIClient();
  if (!client) {
    return {
      success: false,
      error: "OPENAI_API_KEY tanımlı değil. Proje köküne .env dosyası ekleyin.",
    };
  }

  const settings = getAISettings();

  if (input.durationSec < settings.minDurationSec) {
    return {
      success: false,
      error: `Kayıt çok kısa. En az ${settings.minDurationSec} saniye konuşun.`,
    };
  }

  if (input.durationSec > settings.maxDurationSec) {
    return {
      success: false,
      error: `Kayıt çok uzun. Maksimum ${settings.maxDurationSec} saniye.`,
    };
  }

  try {
    const audioBuffer = Buffer.from(input.audioBase64, "base64");
    if (audioBuffer.length < 1000) {
      return { success: false, error: "Ses dosyası boş veya geçersiz." };
    }

    const { text: transcript, detectedLanguage } = await transcribeAudio(
      client,
      audioBuffer,
      input.mimeType,
      settings,
    );
    const assessment = await assessTranscript(
      client,
      transcript,
      input.durationSec,
      detectedLanguage,
      settings,
      input.audioMetrics,
    );

    const languageAnalysis = buildLanguageAnalysis(assessment, detectedLanguage);
    const detailedAnalysis = buildDetailedAnalysis(assessment);
    const id = `asm_${Date.now().toString(36)}`;
    const record: StoredAssessment = {
      success: true,
      id,
      cefrLevel: assessment.cefrLevel as CefrLevel,
      cefrDescription: assessment.cefrDescription,
      confidence: assessment.confidence,
      scores: assessment.scores,
      feedback: assessment.feedback,
      transcript,
      durationSec: input.durationSec,
      createdAt: new Date().toISOString(),
      languageAnalysis,
      detailedAnalysis,
      modelUsed: settings.chatModel,
      whisperModel: settings.whisperModel,
    };

    addAssessment(record);

    return {
      success: true,
      id: record.id,
      cefrLevel: record.cefrLevel,
      cefrDescription: record.cefrDescription,
      confidence: record.confidence,
      scores: record.scores,
      feedback: record.feedback,
      transcript: record.transcript,
      durationSec: record.durationSec,
      createdAt: record.createdAt,
      languageAnalysis: record.languageAnalysis,
      detailedAnalysis: record.detailedAnalysis,
    };
  } catch (err) {
    if (err instanceof z.ZodError) {
      console.error("[runSpeechAnalysis] validation", err.issues);
      return { success: false, error: "Analiz yanıtı işlenemedi. Lütfen tekrar deneyin." };
    }
    const message =
      err instanceof Error && err.message === "Model returned invalid JSON"
        ? "Analiz yanıtı eksik geldi. Lütfen tekrar deneyin."
        : err instanceof Error
          ? err.message
          : "Analiz başarısız";
    console.error("[runSpeechAnalysis]", err);
    return { success: false, error: message };
  }
}
