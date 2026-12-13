import { ConcernsData, CopySection, HeroSection, JourneySection, StatsSection } from "@/components/home/HomeSections";
import CategoryStrip from "@/components/home/CategoryStrip";
import { Suspense } from "react";
import ConcernRail from "@/components/home/ConcernRail";
import WhyGopal from "@/components/home/WhyGopal";
import StorySplit from "@/components/home/StorySplit";
import DoshaSection from "@/components/home/DoshaSection";
import Newsletter from "@/components/home/Newsletter";
import BestSellers from "@/components/home/BestSellers";
import Testimonials from "@/components/home/Testimonials";
import BlogStrip from "@/components/home/BlogStrip";

// Providers (a Client Component) wraps every page, so Next's dev-only instant-navigation check cannot render it.
export const instant = false;

export default function Home() {
  return (
    <>
      <HeroSection />
      <CategoryStrip />
      <CopySection id="concerns" render={(c) => <Suspense fallback={<ConcernRail {...c} />}><ConcernsData {...c} /></Suspense>} />
      <CopySection id="bestsellers" render={(c) => <BestSellers {...c} />} />
      <JourneySection />
      <CopySection id="why" render={(c, h) => <WhyGopal {...c} items={h.why} />} />
      <CopySection id="story" render={(c, h) => <StorySplit {...c} story={h.story} />} />
      <CopySection id="doshas" render={(c, h) => <DoshaSection {...c} items={h.doshas} />} />
      <StatsSection />
      <CopySection id="testimonials" render={(c) => <Testimonials {...c} />} />
      <BlogStrip />
      <CopySection id="newsletter" render={(c) => <Newsletter {...c} />} />
    </>
  );
}
