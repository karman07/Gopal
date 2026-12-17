import type { ReactNode, SVGProps } from "react";

type P = { size?: number } & Omit<SVGProps<SVGSVGElement>, "children">;
const base = (size: number, p: SVGProps<SVGSVGElement>, kids: ReactNode, filled = false) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...(filled ? { fill: "currentColor" } : { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const })} {...p}>{kids}</svg>
);

export const Instagram = ({ size = 20, ...p }: P) => base(size, p, <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" /></>);
export const Facebook = ({ size = 20, ...p }: P) => base(size, p, <path d="M13.6 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.6-1.5h1.5V4.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.3v3h2.5V21h2.8Z" />, true);
export const Youtube = ({ size = 20, ...p }: P) => base(size, p, <><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="m10.2 9.2 4.6 2.8-4.6 2.8V9.2Z" fill="currentColor" /></>);
export const XSocial = ({ size = 20, ...p }: P) => base(size, p, <path d="M17.5 3h3.2l-7 8 8.2 10h-6.4l-5-6.1L4.7 21H1.5l7.5-8.6L1.1 3h6.5l4.5 5.6L17.5 3Zm-1.1 16.2h1.8L6.7 4.7H4.8l11.6 14.5Z" />, true);
export const LinkIcon = ({ size = 20, ...p }: P) => base(size, p, <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />);
export const ArrowRight = ({ size = 18, ...p }: P) => base(size, p, <path d="M4 12h15m-5-5 5 5-5 5" />);
export const ArrowLeft = ({ size = 18, ...p }: P) => base(size, p, <path d="M20 12H5m5-5-5 5 5 5" />);
export const Clock = ({ size = 16, ...p }: P) => base(size, p, <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>);
export const Calendar = ({ size = 16, ...p }: P) => base(size, p, <><rect x="4" y="5.5" width="16" height="14" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>);
export const MapPin = ({ size = 18, ...p }: P) => base(size, p, <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>);
export const Phone = ({ size = 18, ...p }: P) => base(size, p, <path d="M6.5 4h3l1.5 4-2 1.3a11 11 0 0 0 5.7 5.7L16 13l4 1.5v3a2 2 0 0 1-2.2 2A14.5 14.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z" />);
export const Mail = ({ size = 18, ...p }: P) => base(size, p, <><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></>);
export const Check = ({ size = 18, ...p }: P) => base(size, p, <path d="m5 12.5 4.5 4.5L19 7.5" />);

const SOCIAL: Record<string, (p: P) => ReactNode> = { instagram: Instagram, facebook: Facebook, youtube: Youtube, x: XSocial, twitter: XSocial };
export function SocialIcon({ name, size = 18, ...p }: { name: string } & P) {
  const C = SOCIAL[name.toLowerCase()] ?? LinkIcon;
  return <C size={size} {...p} />;
}
