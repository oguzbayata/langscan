export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type SkillScores = {
  pronunciation: number;
  grammar: number;
  vocabulary: number;
  fluency: number;
};

export type LanguageSegment = {
  language: string;
  code: string;
  sharePercent: number;
  cefrLevel: CefrLevel;
  cefrDescription: string;
};

export type LanguageAnalysis = {
  primaryLanguage: string;
  primaryCode: string;
  isMixed: boolean;
  languages: LanguageSegment[];
  mixSummary: string;
  whisperDetected?: string;
};

export type VoiceProfile = {
  speechRateWpm: number;
  speechRateLabel: string;
  tone: string;
  toneScore: number;
  voiceQualityScore: number;
  voiceQualityNotes: string;
  perceivedGender: string;
  genderConfidence: number;
  accent: string;
  accentNotes: string;
  stressAndEmphasis: string;
  intonation: string;
  clarityScore: number;
  pausePattern: string;
  energyLevel: string;
};

export type LearningResource = {
  title: string;
  authorOrChannel: string;
  type: "book" | "course" | "youtube" | "podcast" | "app";
  level: string;
  reason: string;
  url: string;
};

export type TranscriptWord = {
  text: string;
  isCorrect: boolean;
  issueType?: "pronunciation" | "grammar" | "vocabulary" | "fluency" | "mixed_language" | null;
  correction?: string;
  note?: string;
};

export type TranscriptSentence = {
  text: string;
  words: TranscriptWord[];
  analysis: string;
  hasErrors: boolean;
};

export type TranscriptBreakdown = {
  sentences: TranscriptSentence[];
  errorCount: number;
  wordCount: number;
};

export type DetailedAnalysis = {
  executiveSummary: string;
  voiceProfile: VoiceProfile;
  strengths: string[];
  weaknesses: string[];
  skillNotes: {
    pronunciation: string;
    grammar: string;
    vocabulary: string;
    fluency: string;
  };
  transcriptBreakdown: TranscriptBreakdown;
  resources: LearningResource[];
  weeklyPlan: string[];
  nextMilestone: string;
  investorNote: string;
};

export type AudioMetrics = {
  averageVolume: number;
  peakVolume: number;
  silenceRatio: number;
  sampleCount: number;
};

export type AnalysisResult = {
  success: true;
  id: string;
  cefrLevel: CefrLevel;
  cefrDescription: string;
  confidence: number;
  scores: SkillScores;
  feedback: string;
  transcript: string;
  durationSec: number;
  createdAt: string;
  languageAnalysis: LanguageAnalysis;
  detailedAnalysis: DetailedAnalysis;
};

export type AnalysisError = {
  success: false;
  error: string;
};

export type AnalysisResponse = AnalysisResult | AnalysisError;

export type StoredAssessment = AnalysisResult & {
  modelUsed: string;
  whisperModel: string;
};

export type AISettings = {
  chatModel: string;
  whisperModel: string;
  language: string;
  minDurationSec: number;
  maxDurationSec: number;
  systemPrompt: string;
};

export const DEFAULT_AI_SETTINGS: AISettings = {
  chatModel: "gpt-4o-mini",
  whisperModel: "whisper-1",
  language: "auto",
  minDurationSec: 5,
  maxDurationSec: 90,
  systemPrompt: `You are a world-class multilingual speech coach and language assessment expert producing investor-grade detailed reports.

Analyze the transcript and metadata. Return ONLY valid JSON matching this structure:

{
  "primaryLanguage": "English",
  "primaryCode": "en",
  "isMixed": false,
  "mixSummary": "Konuşma tamamen İngilizce.",
  "languages": [{"language":"English","code":"en","sharePercent":100,"cefrLevel":"<A1-C2>","cefrDescription":"<level name>"}],
  "cefrLevel": "<A1|A2|B1|B2|C1|C2 based on scores>",
  "cefrDescription": "<Beginner|Elementary|Intermediate|Upper Intermediate|Advanced|Proficiency>",
  "confidence": 0.78,
  "scores": {"pronunciation":70,"grammar":65,"vocabulary":72,"fluency":68},
  "feedback": "One actionable Turkish sentence",
  "executiveSummary": "3-4 sentence Turkish executive summary of overall performance",
  "voiceProfile": {
    "speechRateWpm": 120,
    "speechRateLabel": "normal",
    "tone": "Turkish description of emotional tone and delivery style",
    "toneScore": 75,
    "voiceQualityScore": 72,
    "voiceQualityNotes": "Turkish notes on clarity, breath, projection, mic quality",
    "perceivedGender": "belirsiz",
    "genderConfidence": 0.4,
    "accent": "Turkish-influenced English",
    "accentNotes": "Turkish details on accent origin and specific phoneme issues",
    "stressAndEmphasis": "Turkish analysis of word/sentence stress patterns",
    "intonation": "Turkish analysis of pitch patterns and question/statement intonation",
    "clarityScore": 74,
    "pausePattern": "Turkish analysis of pauses, fillers, hesitations",
    "energyLevel": "Turkish description: düşük/orta/yüksek"
  },
  "strengths": ["Turkish strength 1", "Turkish strength 2", "Turkish strength 3"],
  "weaknesses": ["Turkish weakness 1", "Turkish weakness 2", "Turkish weakness 3"],
  "skillNotes": {
    "pronunciation": "2-3 Turkish sentences with specific phoneme/word examples from transcript",
    "grammar": "2-3 Turkish sentences citing grammar patterns observed",
    "vocabulary": "2-3 Turkish sentences on lexical range and word choice",
    "fluency": "2-3 Turkish sentences on flow, fillers, self-correction"
  },
  "transcriptBreakdown": {
    "sentences": [
      {
        "text": "I went to the beach yesterday",
        "hasErrors": true,
        "analysis": "Turkish sentence-level comment",
        "words": [
          {"text": "I", "isCorrect": true},
          {"text": "went", "isCorrect": true},
          {"text": "to", "isCorrect": true},
          {"text": "the", "isCorrect": true},
          {"text": "beach", "isCorrect": false, "issueType": "pronunciation", "correction": "beach", "note": "i: sesi kısa"},
          {"text": "yesterday", "isCorrect": true}
        ]
      }
    ],
    "errorCount": 1,
    "wordCount": 6
  },
  "resources": [
    {"title":"English Grammar in Use","authorOrChannel":"Raymond Murphy","type":"book","level":"B1","reason":"Turkish why this fits","url":"https://www.cambridge.org/"},
    {"title":"BBC Learning English","authorOrChannel":"BBC","type":"youtube","level":"B1","reason":"Turkish reason","url":"https://www.youtube.com/@bbclearningenglish"},
    {"title":"Duolingo English","authorOrChannel":"Duolingo","type":"app","level":"B1","reason":"Turkish reason","url":"https://www.duolingo.com/"}
  ],
  "weeklyPlan": ["Pazartesi: ...", "Salı: ...", "Çarşamba: ...", "Perşembe: ...", "Cuma: ..."],
  "nextMilestone": "Turkish description of the next CEFR milestone and how to reach it",
  "investorNote": "1-2 Turkish sentences on learning trajectory and ROI of recommended practice"
}

Rules:
- Detect ALL languages; handle code-switching with sharePercent summing ~100
- Use provided speechRateWpm if given; otherwise estimate from transcript word count and duration
- Use audio metrics (volume, silence) to inform voiceQualityNotes and pausePattern
- perceivedGender: "erkek", "kadın", or "belirsiz" — estimate from linguistic patterns only, genderConfidence 0-1
- speechRateLabel: "çok yavaş"|"yavaş"|"normal"|"hızlı"|"çok hızlı"
- All descriptive text in Turkish except proper nouns and resource titles
- resources: provide 5-8 items mixing books, courses, YouTube, apps, podcasts — REAL well-known resources with valid URLs (prefer official sites or youtube.com/@channel URLs; use youtube.com/results?search_query=... if unsure)
- resources[].type MUST be exactly one of these English values: book, course, youtube, podcast, app (never Turkish like kitap or uygulama)
- resources must match detected primary language and CEFR level
- strengths/weaknesses: 3-5 items each, specific to transcript
- weeklyPlan: 5 concrete daily tasks in Turkish
- transcriptBreakdown: CRITICAL — split transcript into sentences; for EACH sentence provide EVERY word as separate token in words array; mark isCorrect=false for mispronounced, grammatically wrong, wrong word choice, or unclear words; include correction and short Turkish note for errors; issueType: pronunciation|grammar|vocabulary|fluency|mixed_language; analysis is Turkish sentence comment; errorCount and wordCount must be accurate
- scores 0-100 integers; confidence 0-1
- CEFR calibration: cefrLevel MUST match average skill score band — A1(0-35), A2(36-45), B1(46-58), B2(59-72), C1(73-85), C2(86-100). Use the FULL scale; do NOT default to B1 or A1 without evidence
- Vary scores realistically across skills; avoid giving identical scores every time
- Short transcript (<15 words): max A2, low confidence; long rich transcript (60+ words): can reach B2-C2 if warranted
- Be honest; short audio = lower confidence`,
};

export type QueryLogEntry = {
  id: string;
  createdAt: string;
  durationSec: number;
  primaryLanguage: string;
  isMixed: boolean;
  languages: string;
  cefrLevel: CefrLevel;
  confidence: number;
  transcriptPreview: string;
  mixSummary: string;
  errorCount: number;
  feedback: string;
  executiveSummary: string;
  modelUsed: string;
  whisperModel: string;
};

export type AnalyticsSnapshot = {
  dailyAssessments: { date: string; count: number }[];
  cefrDistribution: { level: string; count: number }[];
  languageDistribution: { language: string; count: number }[];
  funnelData: { stage: string; users: number; rate: number }[];
  calibrationMetrics: {
    humanAgreement: number | null;
    withinOneLevel: number | null;
    turkishAccentPcc: number | null;
    globalBaselinePcc: number | null;
    datasetSize: number;
    annotatedHours: number;
    lastCalibration: string | null;
    modelsActive: string[];
  };
  recentAssessments: StoredAssessment[];
  queryLog: QueryLogEntry[];
};

export type AIStatus = {
  configured: boolean;
  chatModel: string;
  whisperModel: string;
  totalAssessments: number;
  apiKeySource: "env" | "runtime" | "none";
  maskedApiKey: string | null;
};
