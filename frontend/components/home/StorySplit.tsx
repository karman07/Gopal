import Link from "next/link";
import Art from "@/components/Art";
import { DEFAULT_HOME } from "@/lib/home";
import { imgUrl, type Story } from "@/lib/types";
import { SECTION_COPY } from "@/lib/copy";

const safe = (h?: string) => (h && /^(\/|https?:\/\/)/.test(h) ? h : "/about");
export default function StorySplit({ story = DEFAULT_HOME.story, eyebrow = SECTION_COPY.story.eyebrow, title = SECTION_COPY.story.title }: { story?: Story; eyebrow?: string; title?: string }) {
  return (
    <section className="section-y bg-cream">
      <div className="container-x grid items-center gap-10 md:grid-cols-2 md:gap-20">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-line">
          <Art tone="farm" src={imgUrl(story.image)} alt="Our workshop" className="size-full transition-transform duration-[2000ms] hover:scale-[1.03]" />
        </div>
        <div>
          <span className="eyebrow mb-4">{eyebrow}</span>
          <h2 className="heading-xl mb-6">{title}</h2>
          <p className="max-w-md text-sm font-light leading-relaxed text-muted md:text-base">
            {story.text}
          </p>
          {story.buttonLabel && <Link href={safe(story.buttonHref)} className="btn-secondary mt-8">{story.buttonLabel}</Link>}
        </div>
      </div>
    </section>
  );
}
