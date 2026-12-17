"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/Icon";
import DoshaQuiz from "./DoshaQuiz";

/** "Find your dosha" button that opens the quiz in a modal dialog. */
export default function DoshaQuizDialog({ className = "btn-secondary", children = "Find your dosha" }: { className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", key);
    const btn = trigger.current;
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", key); btn?.focus(); };
  }, [open]);

  return (
    <>
      <button ref={trigger} type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog">{children}</button>
      {open && createPortal(
        <div className="fixed inset-0 z-[70] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <div className="absolute inset-0 bg-green-deep/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          {/* data-lenis-prevent: let the dialog scroll on its own instead of the page behind it */}
          <div data-lenis-prevent className="relative max-h-[92svh] w-full max-w-xl overflow-y-auto rounded-3xl border border-line bg-cream p-5 shadow-2xl sm:p-8">
            <button ref={closeBtn} type="button" aria-label="Close" onClick={() => setOpen(false)} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border border-line bg-white text-green transition-colors hover:border-green"><Icon name="close" size={18} /></button>
            <div className="mb-6 pr-10"><span className="eyebrow mb-2">Know your prakriti</span><h2 id={titleId} className="font-serif text-3xl font-light md:text-4xl">Which dosha leads?</h2></div>
            <DoshaQuiz onNavigate={() => setOpen(false)} />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
