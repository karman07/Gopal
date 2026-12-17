"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ImageUpload } from "@/components/fields";
import Icon, { type IconName } from "@/components/Icon";
import { Notice, PageHeader } from "@/components/ui";
import { FRONTEND_URL } from "@/app/constants";
import Link from "next/link";
import { api } from "@/lib/api";
import ListEditor from "@/components/ListEditor";

const SECTIONS: [string, string, string, string][] = [
  ["concerns", "Shop by concern", "Shop by concern", "What would you like to support?"],
  ["bestsellers", "Best sellers", "Best sellers", "Loved by our community"],
  ["journey", "Herb-to-bottle journey", "The Journey", "From herb to bottle"],
  ["why", "Why Gopal", "Why Gopal", "Care you can taste and trust"],
  ["story", "Our story", "Our story", "Ayurveda, the way it was meant to be made"],
  ["doshas", "Doshas", "Know your prakriti", "Three doshas, one balance"],
  ["testimonials", "Testimonials", "Kind words", "From our customers"],
  ["journal", "Journal strip", "Journal", "Notes on Ayurveda"],
  ["newsletter", "Newsletter", "Stay in touch", "Quiet notes on Ayurveda"],
];

const TABS = ["Announcement", "Carousel", "Journey steps", "Why Gopal", "Doshas", "Numbers", "Our story", "Section headings"] as const;
const SHORTCUTS: { title: string; text: string; href?: string; tab?: (typeof TABS)[number]; icon: IconName }[] = [
  { title: "Top announcement bar", text: "The thin green strip above the menu", tab: "Announcement", icon: "alert" },
  { title: "Carousel (hero)", text: "Slides: photo, headline, text and button. Add as many as you like", tab: "Carousel", icon: "image" },
  { title: "Section titles", text: "“Shop by concern”, “Best sellers” and the rest", tab: "Section headings", icon: "blog" },
  { title: "Journey steps", text: "Herb-to-bottle steps. Add, remove, rename", tab: "Journey steps", icon: "image" },
  { title: "About page", text: "Story sections with photos, team, principles", href: "/about", icon: "blog" },
  { title: "Category circles", text: "Churna, Oils, Tablets… names and photos", href: "/categories", icon: "categories" },
  { title: "Concern cards", text: "Digestion, Immunity… photos and lines", href: "/concerns", icon: "concerns" },
  { title: "Products", text: "Photos, prices, best-seller flag", href: "/products", icon: "products" },
  { title: "Phone, address, policies", text: "Footer and contact page details", href: "/settings", icon: "settings" },
];

export default function HomepagePage() {
  const { token } = useAuth();
  const [v, setV] = useState<any>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Announcement");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ t: "green" | "red"; m: string } | null>(null);
  useEffect(() => { if (token) api("/admin/settings", { token }).then((s) => setV(s.homepage)).catch((e) => setMsg({ t: "red", m: e.message })); }, [token]);
  if (!v) return msg ? <Notice tone="red">{msg.m}</Notice> : <div className="h-60 animate-pulse rounded-2xl bg-surface-2" />;
  const list = (k: string) => (Array.isArray(v[k]) ? v[k] : []);
  const setList = (k: string) => (a: any[]) => setV({ ...v, [k]: a });
  const setCopy = (id: string, k: "eyebrow" | "title", val: string) => setV({ ...v, copy: { ...(v.copy ?? {}), [id]: { ...(v.copy?.[id] ?? {}), [k]: val } } });
  async function save() {
    setSaving(true); setMsg(null);
    try { await api("/admin/settings/homepage", { method: "PUT", body: v, token }); setMsg({ t: "green", m: "Saved. The website updates within a minute or two." }); }
    catch (x) { setMsg({ t: "red", m: (x as Error).message }); } finally { setSaving(false); }
  }
  return (
    <>
      <PageHeader title="Homepage content" description="Change what visitors see on the front page. Pick what you want to edit below.">
        <a href={FRONTEND_URL} target="_blank" rel="noreferrer" className="btn btn-secondary"><Icon name="external" size={16} /> Preview website</a>
      </PageHeader>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SHORTCUTS.map((c) => {
          const inner = (<><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-green/8 text-green"><Icon name={c.icon} size={19} /></span><span><span className="block text-sm font-medium text-green">{c.title}</span><span className="block text-xs text-muted">{c.text}</span></span></>);
          const cls = `card flex items-center gap-3 p-3.5 text-left transition-colors hover:border-gold ${c.tab && tab === c.tab ? "!border-green ring-1 ring-green" : ""}`;
          return c.href ? <Link key={c.title} href={c.href} className={cls}>{inner}</Link> : <button key={c.title} type="button" className={cls} onClick={() => setTab(c.tab!)}>{inner}</button>;
        })}
      </div>

      <div className="card">
        <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-3">
          {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-t-lg px-4 py-2.5 text-sm transition-colors ${tab === t ? "border-b-2 border-green font-medium text-green" : "text-muted hover:text-green"}`}>{t}</button>)}
        </div>
        <div className="p-6">
          {tab === "Announcement" && (
            <div className="max-w-2xl"><label className="label" htmlFor="ann">Announcement text</label><input id="ann" className="input" value={v.announcement ?? ""} onChange={(e) => setV({ ...v, announcement: e.target.value })} /><p className="mt-2 text-xs text-muted">Shown in the thin strip at the very top of every page. Keep it short, e.g. a delivery or offer note.</p></div>
          )}
          {tab === "Carousel" && <ListEditor noun="slide" titleKey="title" min={1} items={list("slides")} onChange={setList("slides")} blank={() => ({ image: "", eyebrow: "", title: "New slide", text: "", ctaLabel: "Shop now", ctaHref: "/products" })}
            hint="The big scrolling banner at the top of the home page. Use any number of slides. Wide landscape photos work best."
            fields={[{ key: "image", label: "Background photo", kind: "image" }, { key: "eyebrow", label: "Small label" }, { key: "title", label: "Headline" }, { key: "text", label: "Description", kind: "textarea" }, { key: "ctaLabel", label: "Button text" }, { key: "ctaHref", label: "Button link (e.g. /products)", placeholder: "/products" }]} />}
          {tab === "Journey steps" && <ListEditor noun="step" titleKey="title" items={list("journey")} onChange={setList("journey")} blank={() => ({ title: "New step", text: "", image: "" })} hint="The “from herb to bottle” scroll section. Each step has its own photo; add as many as you need." fields={[{ key: "image", label: "Photo", kind: "image" }, { key: "title", label: "Step name" }, { key: "text", label: "Description", kind: "textarea" }]} />}
          {tab === "Why Gopal" && <ListEditor noun="card" titleKey="title" items={list("why")} onChange={setList("why")} blank={() => ({ title: "New card", text: "", icon: "leaf" })} hint="The small icon cards under “Why Gopal”." fields={[{ key: "icon", label: "Icon", kind: "select", options: [["leaf", "Leaf"], ["flask", "Flask"], ["shield", "Shield"], ["truck", "Truck"]] }, { key: "title", label: "Title" }, { key: "text", label: "Description", kind: "textarea" }]} />}
          {tab === "Doshas" && <ListEditor noun="dosha" titleKey="name" items={list("doshas")} onChange={setList("doshas")} blank={() => ({ name: "New dosha", element: "", text: "", image: "" })} hint="The expanding photo panels in the dosha section." fields={[{ key: "image", label: "Photo", kind: "image" }, { key: "name", label: "Name" }, { key: "element", label: "Element / tagline" }, { key: "text", label: "Description", kind: "textarea" }]} />}
          {tab === "Numbers" && <ListEditor noun="number" titleKey="label" items={list("stats")} onChange={setList("stats")} blank={() => ({ value: 100, suffix: "+", label: "New stat" })} hint="The big counters on the green band." fields={[{ key: "value", label: "Number", kind: "number" }, { key: "suffix", label: "After the number (e.g. +, %)" }, { key: "label", label: "Label", span: true }]} />}
          {tab === "Our story" && (
            <div className="grid max-w-3xl gap-4 md:grid-cols-[11rem_1fr]">
              <div><span className="label">Photo</span><ImageUpload value={v.story?.image} onChange={(u: string) => setV({ ...v, story: { ...(v.story ?? {}), image: u } })} /></div>
              <div className="space-y-3">
                <div><label className="label" htmlFor="st-t">Paragraph</label><textarea id="st-t" rows={4} className="input" value={v.story?.text ?? ""} onChange={(e) => setV({ ...v, story: { ...(v.story ?? {}), text: e.target.value } })} /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="label" htmlFor="st-b">Button text</label><input id="st-b" className="input" value={v.story?.buttonLabel ?? ""} onChange={(e) => setV({ ...v, story: { ...(v.story ?? {}), buttonLabel: e.target.value } })} /></div>
                  <div><label className="label" htmlFor="st-h">Button link</label><input id="st-h" className="input" placeholder="/about" value={v.story?.buttonHref ?? ""} onChange={(e) => setV({ ...v, story: { ...(v.story ?? {}), buttonHref: e.target.value } })} /></div>
                </div>
              </div>
            </div>
          )}
          {tab === "Section headings" && (
            <div className="space-y-4">
              <p className="text-sm text-muted">Edit the small label and the heading of each home section. Leave blank to use the default shown in grey.</p>
              {SECTIONS.map(([id, name, de, dt]) => (
                <div key={id} className="grid gap-3 border-t border-line pt-4 md:grid-cols-[11rem_1fr_2fr] md:items-end">
                  <span className="text-sm font-medium">{name}</span>
                  <div><label className="label" htmlFor={`${id}-e`}>Label</label><input id={`${id}-e`} className="input" placeholder={de} value={v.copy?.[id]?.eyebrow ?? ""} onChange={(e) => setCopy(id, "eyebrow", e.target.value)} /></div>
                  <div><label className="label" htmlFor={`${id}-t`}>Heading</label><input id={`${id}-t`} className="input" placeholder={dt} value={v.copy?.[id]?.title ?? ""} onChange={(e) => setCopy(id, "title", e.target.value)} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="sticky bottom-0 flex items-center gap-3 rounded-b-2xl border-t border-line bg-white/95 px-6 py-3 backdrop-blur">
          <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
          {msg && <Notice tone={msg.t}>{msg.m}</Notice>}
        </div>
      </div>
    </>
  );
}
