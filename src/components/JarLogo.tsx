type Props = { size?: number; variant?: "color" | "light"; className?: string; title?: string };

/** The FamJam jam-jar mark. */
export function JarLogo({ size = 40, variant = "color", className, title }: Props) {
  const lid = variant === "light" ? "#431407" : "#7C2D12";
  const body = variant === "light" ? "#FFFFFF" : "#F2640F";
  const heart = variant === "light" ? "#F2640F" : "#FFFFFF";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect x="15" y="5" width="34" height="11" rx="4" fill={lid} />
      <rect x="19" y="15" width="26" height="5" fill={lid} />
      <rect x="9" y="18" width="46" height="42" rx="15" fill={body} />
      {variant === "color" && <rect x="15" y="25" width="4" height="13" rx="2" fill="#FFFFFF" opacity="0.4" />}
      <path
        d="M32 50 C22 43 17.5 37.5 21.5 32 C24.5 28 29.5 28.5 32 32.5 C34.5 28.5 39.5 28 42.5 32 C46.5 37.5 42 43 32 50 Z"
        fill={heart}
      />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-bold tracking-tight ${className}`}>
      <span className="text-lid">Fam</span>
      <span className="text-ember">Jam</span>
    </span>
  );
}
