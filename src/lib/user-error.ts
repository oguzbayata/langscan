const HTML_TAG = /<\s*\/?[a-z][\s\S]*?>/i;

export function stripHtml(text: string): string {
  return text
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function toUserFriendlyError(err: unknown): string {
  const fallback = "Analiz tamamlanamadı. Lütfen tekrar deneyin.";

  if (err == null) return fallback;

  let raw = "";
  if (typeof err === "string") raw = err;
  else if (err instanceof Error) raw = err.message;
  else raw = String(err);

  if (HTML_TAG.test(raw) || raw.includes("<!doctype") || raw.includes("<!DOCTYPE")) {
    return fallback;
  }

  if (raw.length > 280) {
    return fallback;
  }

  const lower = raw.toLowerCase();
  if (lower.includes("failed to fetch") || lower.includes("networkerror")) {
    return "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.";
  }
  if (lower.includes("timeout") || lower.includes("timed out")) {
    return "Analiz zaman aşımına uğradı. Daha kısa bir kayıt deneyin.";
  }
  if (lower.includes("unexpected token") || lower.includes("json")) {
    return "Sunucu yanıtı işlenemedi. Lütfen tekrar deneyin.";
  }

  return raw.trim() || fallback;
}
