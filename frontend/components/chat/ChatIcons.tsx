import type { ReactNode, SVGProps } from "react";

type P = { size?: number } & Omit<SVGProps<SVGSVGElement>, "children">;
const stroke = (size: number, p: SVGProps<SVGSVGElement>, kids: ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{kids}</svg>
);

export const SendIcon = ({ size = 18, ...p }: P) => stroke(size, p, <path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8 21 3Z" />);
export const CloseIcon = ({ size = 18, ...p }: P) => stroke(size, p, <path d="M6 6l12 12M18 6 6 18" />);
export const MinimizeIcon = ({ size = 18, ...p }: P) => stroke(size, p, <path d="M5 12h14" />);
export const RefreshIcon = ({ size = 16, ...p }: P) => stroke(size, p, <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />);
export const SparkIcon = ({ size = 16, ...p }: P) => stroke(size, p, <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />);
export const LeafIcon = ({ size = 16, ...p }: P) => stroke(size, p, <path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15M5 19c2-4 5-7 9-9" />);
export const TruckIcon = ({ size = 16, ...p }: P) => stroke(size, p, <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />);
export const StethoscopeIcon = ({ size = 16, ...p }: P) => stroke(size, p, <path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-2M20 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM5 3h2M13 3h2" />);
export const BagIcon = ({ size = 16, ...p }: P) => stroke(size, p, <path d="M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2" />);
export const ArrowIcon = ({ size = 14, ...p }: P) => stroke(size, p, <path d="M5 12h14m-5-5 5 5-5 5" />);
export const ChatBubbleIcon = ({ size = 26, ...p }: P) => stroke(size, p, <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5v-8ZM8.5 8.5h7M8.5 11.5h4" />);

/** Brand avatar: a lotus over a leaf on a green disc, drawn in the Gopal palette. */
export function AssistantAvatar({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Gopal assistant" className={className}>
      <defs>
        <linearGradient id="gav-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2F5D43" /><stop offset="1" stopColor="#14291D" /></linearGradient>
        <linearGradient id="gav-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D8BC83" /><stop offset="1" stopColor="#B8975A" /></linearGradient>
      </defs>
      <circle cx="24" cy="24" r="24" fill="url(#gav-bg)" />
      <circle cx="24" cy="24" r="22.5" fill="none" stroke="#B8975A" strokeOpacity="0.45" />
      {/* lotus */}
      <path d="M24 12c3.2 3.4 4.6 7.4 0 14-4.6-6.6-3.2-10.6 0-14Z" fill="url(#gav-gold)" />
      <path d="M24 26c-1-6-5.5-8.6-10-8 .2 5 3.2 8.6 10 8Z" fill="#F7F3E8" fillOpacity="0.92" />
      <path d="M24 26c1-6 5.5-8.6 10-8-.2 5-3.2 8.6-10 8Z" fill="#F7F3E8" fillOpacity="0.92" />
      <path d="M24 27c-3.6.4-7.6-1.4-9.4-5.2 3.4-.6 7.6.8 9.4 5.2Z" fill="#F7F3E8" fillOpacity="0.6" />
      <path d="M24 27c3.6.4 7.6-1.4 9.4-5.2-3.4-.6-7.6.8-9.4 5.2Z" fill="#F7F3E8" fillOpacity="0.6" />
      {/* base leaf */}
      <path d="M12 33c4.5-3.2 8-4.2 12-4.2s7.5 1 12 4.2c-4 3.6-8 4.8-12 4.8s-8-1.2-12-4.8Z" fill="#8DAA91" fillOpacity="0.85" />
    </svg>
  );
}
