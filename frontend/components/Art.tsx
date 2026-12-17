import SmartImg from "@/components/ui/SmartImg";
import type { CSSProperties } from "react";

/**
 * Placeholder artwork built only from THEME variables.
 * Swapped for generated/real images later by passing `src`.
 */
const TONES = {
  herb: "radial-gradient(120% 90% at 20% 15%, color-mix(in srgb, var(--c-green-hover) 80%, #fff) 0%, var(--c-green) 45%, var(--c-green-deep) 100%)",
  bottle:
    "radial-gradient(100% 80% at 70% 20%, var(--c-surface) 0%, color-mix(in srgb, var(--c-gold) 55%, var(--c-cream)) 60%, color-mix(in srgb, var(--c-gold) 85%, #000) 100%)",
  farm: "linear-gradient(160deg, color-mix(in srgb, var(--c-green-hover) 70%, var(--c-gold)) 0%, var(--c-green) 100%)",
  clean: "linear-gradient(160deg, var(--c-surface) 0%, color-mix(in srgb, var(--c-green-hover) 35%, var(--c-surface)) 100%)",
  prepare: "linear-gradient(160deg, color-mix(in srgb, var(--c-gold) 70%, var(--c-green)) 0%, color-mix(in srgb, var(--c-green) 80%, #000) 100%)",
  pack: "linear-gradient(160deg, var(--c-surface-2) 0%, color-mix(in srgb, var(--c-gold) 60%, var(--c-cream)) 100%)",
  soft: "linear-gradient(160deg, var(--c-surface) 0%, var(--c-surface-2) 100%)",
  gold: "linear-gradient(160deg, color-mix(in srgb, var(--c-gold) 45%, var(--c-cream)) 0%, var(--c-gold) 100%)",
  deep: "linear-gradient(160deg, var(--c-green) 0%, var(--c-green-deep) 100%)",
} as const;

export type Tone = keyof typeof TONES;

export default function Art({
  tone = "soft",
  src,
  alt = "",
  className = "",
  style,
}: {
  tone?: Tone;
  src?: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <SmartImg src={src} alt={alt} loading="lazy" className={`${/object-(contain|cover)/.test(className) ? "" : "object-cover "}${className}`} style={style} />;
  }
  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={className}
      style={{ background: TONES[tone], ...style }}
    />
  );
}
