import { DEFAULT_HOME } from "@/lib/home";
import type { StatItem } from "@/lib/types";
import CountUp from "./CountUp";

export default function TrustNumbers({ stats = DEFAULT_HOME.stats }: { stats?: StatItem[] }) {
  if (!stats.length) return null;
  return (
    <section className="bg-green py-16 text-cream md:py-24">
      <div className="container-x grid grid-cols-2 gap-10 md:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
        {stats.map((s, i) => (
          <div key={i} className="text-center">
            <div className="font-serif text-5xl font-light text-gold md:text-7xl">
              <CountUp to={Number(s.value) || 0} suffix={s.suffix} />
            </div>
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-cream/80">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
