// Simple line icons (24×24). Decorative by default.
type P = { size?: number; className?: string; filled?: boolean };

const base = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true,
});

export const HomeIcon = ({ size = 26, className }: P) => (
  <svg {...base(size, className)}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
);
export const ChatIcon = ({ size = 26, className }: P) => (
  <svg {...base(size, className)}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>
);
export const PeopleIcon = ({ size = 26, className }: P) => (
  <svg {...base(size, className)}>
    <circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <circle cx="17" cy="9" r="2.5" /><path d="M16 14.5a5 5 0 0 1 5.5 5" />
  </svg>
);
export const HeartIcon = ({ size = 20, className, filled }: P) => (
  <svg {...base(size, className)} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />
  </svg>
);
export const CameraIcon = ({ size = 20, className }: P) => (
  <svg {...base(size, className)}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
export const PlusIcon = ({ size = 22, className }: P) => (
  <svg {...base(size, className)} strokeWidth={2.4}><path d="M12 5v14M5 12h14" /></svg>
);
export const SendIcon = ({ size = 22, className }: P) => (
  <svg {...base(size, className)}><path d="M4 12l16-8-6 16-3-7z" /></svg>
);
export const CloseIcon = ({ size = 22, className }: P) => (
  <svg {...base(size, className)}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const BackIcon = ({ size = 24, className }: P) => (
  <svg {...base(size, className)}><path d="M15 5l-7 7 7 7" /></svg>
);
export const DiceIcon = ({ size = 26, className }: P) => (
  <svg {...base(size, className)}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <circle cx="9" cy="9" r="1.2" fill="currentColor" /><circle cx="15" cy="9" r="1.2" fill="currentColor" />
    <circle cx="9" cy="15" r="1.2" fill="currentColor" /><circle cx="15" cy="15" r="1.2" fill="currentColor" />
  </svg>
);
export const TrophyIcon = ({ size = 22, className }: P) => (
  <svg {...base(size, className)}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" /><path d="M12 13v4M8 20h8M10 17h4" />
  </svg>
);
export const PhotoIcon = ({ size = 26, className }: P) => (
  <svg {...base(size, className)}>
    <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" />
  </svg>
);
export const PlayIcon = ({ size = 18, className }: P) => (
  <svg {...base(size, className)} fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
);
export const SmileIcon = ({ size = 26, className }: P) => (
  <svg {...base(size, className)}>
    <circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" />
    <circle cx="9" cy="10" r="1" fill="currentColor" /><circle cx="15" cy="10" r="1" fill="currentColor" />
  </svg>
);
