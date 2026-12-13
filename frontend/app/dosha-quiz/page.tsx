import type { Metadata } from "next";
import DoshaQuiz from "@/components/home/DoshaQuiz";

export const metadata: Metadata = { title: "Find your dosha" };

export default function Page() {
  return <section className="section-y"><div className="container-x max-w-2xl"><div className="mb-10 text-center"><span className="eyebrow mb-3">Know your prakriti</span><h1 className="heading-xl">Which dosha leads?</h1></div><DoshaQuiz /></div></section>;
}
