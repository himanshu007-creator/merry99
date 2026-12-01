import { ICONS, type IconName } from "./generated";

/**
 * An animated icon from generativeicons.com.
 *
 * The SVG is inlined rather than loaded from a file because SMIL animation
 * only runs in an inline <svg> — an <img> or background-image renders the
 * rest pose and nothing moves. There is no player and no runtime JS; the
 * markup animates itself and takes its colour from `currentColor`.
 */
export default function Icon({
  name,
  size = 20,
  className = "",
  label,
}: {
  name: IconName;
  size?: number;
  className?: string;
  /** Give a label only when the icon is the sole meaning; otherwise it's decorative. */
  label?: string;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 align-middle [&>svg]:h-full [&>svg]:w-full ${className}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}

export type { IconName };
