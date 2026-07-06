import type { LanguageFlagInfo } from "@/lib/language-flags";
import { getFlagImageUrl } from "@/lib/language-flags";

const FLAG_SIZES = {
  sm: { width: 20, height: 14, src: 40 },
  md: { width: 28, height: 20, src: 80 },
  lg: { width: 52, height: 36, src: 160 },
  xl: { width: 280, height: 188, src: 640 },
} as const;

export function FlagImage({
  flag,
  size = "md",
  className = "",
}: {
  flag: LanguageFlagInfo;
  size?: keyof typeof FLAG_SIZES;
  className?: string;
}) {
  const dims = FLAG_SIZES[size];

  return (
    <img
      src={getFlagImageUrl(flag.countryCode, dims.src)}
      alt={`${flag.country} bayrağı`}
      width={dims.width}
      height={dims.height}
      className={`rounded-[3px] object-cover border border-black/10 shadow-sm ${className}`}
      loading="lazy"
      decoding="async"
    />
  );
}

export function LanguageFlagWatermark({ flag }: { flag: LanguageFlagInfo }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
      aria-hidden
    >
      <img
        src={getFlagImageUrl(flag.countryCode, FLAG_SIZES.xl.src)}
        alt=""
        className="select-none rounded-lg object-cover"
        style={{
          width: FLAG_SIZES.xl.width,
          height: FLAG_SIZES.xl.height,
          opacity: 0.16,
          filter: "blur(1px)",
        }}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

export function LanguageFlagBadge({
  flag,
  size = "md",
  showCountry = false,
}: {
  flag: LanguageFlagInfo;
  size?: "sm" | "md" | "lg";
  showCountry?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <FlagImage flag={flag} size={size} />
      {showCountry && (
        <span className="text-[10px] text-muted-foreground">{flag.country}</span>
      )}
    </span>
  );
}
