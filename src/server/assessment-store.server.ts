import type { AISettings, StoredAssessment } from "@/lib/analysis-types";
import { DEFAULT_AI_SETTINGS } from "@/lib/analysis-types";

let assessments: StoredAssessment[] = [];
let aiSettings: AISettings = { ...DEFAULT_AI_SETTINGS };

// Refresh prompt when default rubric is updated (dev server hot reload).
if (!aiSettings.systemPrompt.includes("CEFR calibration")) {
  aiSettings = { ...DEFAULT_AI_SETTINGS, ...aiSettings, systemPrompt: DEFAULT_AI_SETTINGS.systemPrompt };
}

export function getAssessments(): StoredAssessment[] {
  return [...assessments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function addAssessment(record: StoredAssessment): void {
  assessments.unshift(record);
  if (assessments.length > 500) {
    assessments = assessments.slice(0, 500);
  }
}

export function getAISettings(): AISettings {
  return { ...aiSettings };
}

export function updateAISettings(settings: Partial<AISettings>): AISettings {
  aiSettings = { ...aiSettings, ...settings };
  return getAISettings();
}

export function getAssessmentCount(): number {
  return assessments.length;
}
