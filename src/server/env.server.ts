import { config } from "dotenv";
import { resolve } from "node:path";

let loaded = false;
let runtimeApiKey: string | null = null;

function ensureEnvLoaded(): void {
  if (loaded) return;
  loaded = true;

  const root = process.cwd();
  config({ path: resolve(root, ".env"), quiet: true });
  config({ path: resolve(root, ".env.local"), override: true, quiet: true });
}

export function getOpenAIApiKey(): string | null {
  ensureEnvLoaded();
  const fromEnv = process.env.OPENAI_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  if (runtimeApiKey?.trim()) return runtimeApiKey.trim();
  return null;
}

export function setRuntimeOpenAIApiKey(key: string | null): void {
  ensureEnvLoaded();
  runtimeApiKey = key?.trim() || null;
}

export function isOpenAIConfigured(): boolean {
  return Boolean(getOpenAIApiKey());
}

export function maskApiKey(key: string): string {
  if (key.length <= 12) return "••••••••";
  return `${key.slice(0, 7)}••••${key.slice(-4)}`;
}

export function getApiKeySource(): "env" | "runtime" | "none" {
  ensureEnvLoaded();
  if (process.env.OPENAI_API_KEY?.trim()) return "env";
  if (runtimeApiKey?.trim()) return "runtime";
  return "none";
}
