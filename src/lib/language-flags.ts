export type LanguageFlagInfo = {
  code: string;
  countryCode: string;
  country: string;
};

function entry(code: string, countryCode: string, country: string): LanguageFlagInfo {
  return { code, countryCode, country };
}

/** Primary country where the language is most widely spoken (ISO 3166-1 alpha-2). */
const LANGUAGE_REGISTRY: Record<string, LanguageFlagInfo> = {
  en: entry("en", "us", "Amerika Birleşik Devletleri"),
  tr: entry("tr", "tr", "Türkiye"),
  de: entry("de", "de", "Almanya"),
  fr: entry("fr", "fr", "Fransa"),
  es: entry("es", "mx", "Meksika"),
  pt: entry("pt", "br", "Brezilya"),
  it: entry("it", "it", "İtalya"),
  nl: entry("nl", "nl", "Hollanda"),
  ru: entry("ru", "ru", "Rusya"),
  zh: entry("zh", "cn", "Çin"),
  ja: entry("ja", "jp", "Japonya"),
  ko: entry("ko", "kr", "Güney Kore"),
  ar: entry("ar", "eg", "Mısır"),
  hi: entry("hi", "in", "Hindistan"),
  pl: entry("pl", "pl", "Polonya"),
  uk: entry("uk", "ua", "Ukrayna"),
  sv: entry("sv", "se", "İsveç"),
  no: entry("no", "no", "Norveç"),
  da: entry("da", "dk", "Danimarka"),
  fi: entry("fi", "fi", "Finlandiya"),
  el: entry("el", "gr", "Yunanistan"),
  he: entry("he", "il", "İsrail"),
  fa: entry("fa", "ir", "İran"),
  ur: entry("ur", "pk", "Pakistan"),
  bn: entry("bn", "bd", "Bangladeş"),
  vi: entry("vi", "vn", "Vietnam"),
  th: entry("th", "th", "Tayland"),
  id: entry("id", "id", "Endonezya"),
  ms: entry("ms", "my", "Malezya"),
  ro: entry("ro", "ro", "Romanya"),
  cs: entry("cs", "cz", "Çekya"),
  hu: entry("hu", "hu", "Macaristan"),
  bg: entry("bg", "bg", "Bulgaristan"),
  hr: entry("hr", "hr", "Hırvatistan"),
  sr: entry("sr", "rs", "Sırbistan"),
  sk: entry("sk", "sk", "Slovakya"),
  sl: entry("sl", "si", "Slovenya"),
  et: entry("et", "ee", "Estonya"),
  lv: entry("lv", "lv", "Letonya"),
  lt: entry("lt", "lt", "Litvanya"),
  ka: entry("ka", "ge", "Gürcistan"),
  az: entry("az", "az", "Azerbaycan"),
  kk: entry("kk", "kz", "Kazakistan"),
  uz: entry("uz", "uz", "Özbekistan"),
  sw: entry("sw", "tz", "Tanzanya"),
  af: entry("af", "za", "Güney Afrika"),
};

const NAME_ALIASES: Record<string, string> = {
  english: "en",
  turkish: "tr",
  türkçe: "tr",
  turkce: "tr",
  german: "de",
  deutsch: "de",
  almanca: "de",
  french: "fr",
  français: "fr",
  francais: "fr",
  fransızca: "fr",
  fransizca: "fr",
  spanish: "es",
  español: "es",
  espanol: "es",
  ispanyolca: "es",
  portuguese: "pt",
  português: "pt",
  portugues: "pt",
  portekizce: "pt",
  italian: "it",
  italiano: "it",
  italyanca: "it",
  dutch: "nl",
  nederlands: "nl",
  hollandaca: "nl",
  russian: "ru",
  rusça: "ru",
  rusca: "ru",
  chinese: "zh",
  mandarin: "zh",
  çince: "zh",
  cince: "zh",
  japanese: "ja",
  japonca: "ja",
  korean: "ko",
  korece: "ko",
  arabic: "ar",
  arapça: "ar",
  arapca: "ar",
  hindi: "hi",
  hintçe: "hi",
  hintce: "hi",
  polish: "pl",
  polski: "pl",
  lehçe: "pl",
  lehce: "pl",
  ukrainian: "uk",
  ukraynaca: "uk",
  swedish: "sv",
  svenska: "sv",
  isveççe: "sv",
  isveccce: "sv",
  norwegian: "no",
  norsk: "no",
  norveççe: "no",
  danish: "da",
  dansk: "da",
  danca: "da",
  finnish: "fi",
  suomi: "fi",
  fince: "fi",
  greek: "el",
  yunanca: "el",
  hebrew: "he",
  ibranice: "he",
  persian: "fa",
  farsi: "fa",
  farsça: "fa",
  farsca: "fa",
  urdu: "ur",
  urduca: "ur",
  bengali: "bn",
  bangladeşçe: "bn",
  vietnamese: "vi",
  "tiếng việt": "vi",
  vietnamca: "vi",
  thai: "th",
  tayca: "th",
  indonesian: "id",
  "bahasa indonesia": "id",
  endonezce: "id",
  malay: "ms",
  "bahasa melayu": "ms",
  malayca: "ms",
  romanian: "ro",
  română: "ro",
  romence: "ro",
  czech: "cs",
  čeština: "cs",
  çekçe: "cs",
  cekce: "cs",
  hungarian: "hu",
  magyar: "hu",
  macarca: "hu",
  bulgarian: "bg",
  bulgarca: "bg",
  croatian: "hr",
  hrvatski: "hr",
  hırvatça: "hr",
  hırvatca: "hr",
  serbian: "sr",
  sırbça: "sr",
  slovak: "sk",
  slovenčina: "sk",
  slovakça: "sk",
  slovenian: "sl",
  estonian: "et",
  eesti: "et",
  estonca: "et",
  latvian: "lv",
  latviešu: "lv",
  letonca: "lv",
  lithuanian: "lt",
  lietuvių: "lt",
  litvanyaca: "lt",
  georgian: "ka",
  gürcüce: "ka",
  gurcuce: "ka",
  azerbaijani: "az",
  azərbaycan: "az",
  azerice: "az",
  kazakh: "kk",
  kazakça: "kk",
  uzbek: "uz",
  "o'zbek": "uz",
  özbekçe: "uz",
  swahili: "sw",
  svahili: "sw",
  afrikaans: "af",
};

const FALLBACK: LanguageFlagInfo = {
  code: "unknown",
  countryCode: "un",
  country: "Uluslararası",
};

export function getFlagImageUrl(countryCode: string, width = 320): string {
  return `https://flagcdn.com/w${width}/${countryCode.toLowerCase()}.png`;
}

export function resolveLanguageFlag(code?: string, languageName?: string): LanguageFlagInfo {
  const normalizedCode = code?.toLowerCase().trim();
  if (normalizedCode && LANGUAGE_REGISTRY[normalizedCode]) {
    return LANGUAGE_REGISTRY[normalizedCode];
  }

  const nameKey = languageName?.toLowerCase().trim() ?? "";
  const fromName = NAME_ALIASES[nameKey];
  if (fromName && LANGUAGE_REGISTRY[fromName]) {
    return LANGUAGE_REGISTRY[fromName];
  }

  for (const [alias, langCode] of Object.entries(NAME_ALIASES)) {
    if (nameKey.includes(alias) || alias.includes(nameKey)) {
      const info = LANGUAGE_REGISTRY[langCode];
      if (info) return info;
    }
  }

  return normalizedCode
    ? { code: normalizedCode, countryCode: "un", country: languageName ?? "Bilinmiyor" }
    : FALLBACK;
}

export function resolveLanguageFlags(
  languages: { code: string; language: string }[],
): LanguageFlagInfo[] {
  return languages.map((lang) => resolveLanguageFlag(lang.code, lang.language));
}
