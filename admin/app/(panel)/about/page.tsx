"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ImageUpload } from "@/components/fields";
import Icon from "@/components/Icon";
import ListEditor from "@/components/ListEditor";
import { Notice, PageHeader } from "@/components/ui";
import { FRONTEND_URL } from "@/app/constants";
import { api } from "@/lib/api";

const TABS = ["Top banner", "Story sections", "Principles", "Team", "Closing banner"] as const;

export default function AboutAdmin() {
  const { token } = useAuth();
  const [v, setV] = useState<any>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Top banner");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ t: "green" | "red"; m: string } | null>(null);
  useEffect(() => { if (token) api("/admin/settings", { token }).then((s) => setV(s.about ?? {})).catch((e) => setMsg({ t: "red", m: e.message })); }, [token]);
  if (!v) return msg ? <Notice tone="red">{msg.m}</Notice> : <div className="h-60 animate-pulse rounded-2xl bg-surface-2" />;
  const list = (k: string) => (Array.isArray(v[k]) ? v[k] : []);
  const setList = (k: string) => (a: any[]) => setV({ ...v, [k]: a });
  const text = (k: string, label: string, opts: { area?: boolean; ph?: string } = {}) => (
    <div><label className="label" htmlFor={`a-${k}`}>{label}</label>
      {opts.area ? <textarea id={`a-${k}`} rows={3} className="input" placeholder={opts.ph} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
        : <input id={`a-${k}`} className="input" placeholder={opts.ph} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}</div>
  );
  async function save() {
    setSaving(true); setMsg(null);
    try { await api("/admin/settings/about", { method: "PUT", body: v, token }); setMsg({ t: "green", m: "Saved. The About page updates within a minute or two." }); }
    catch (x) { setMsg({ t: "red", m: (x as Error).message }); } finally { setSaving(false); }
  }
  return (
    <>
      <PageHeader title="About page" description="Build the “Our story” page: a top banner, any number of story sections with photos, principles, team and a closing banner.">
        <a href={`${FRONTEND_URL}/about`} target="_blank" rel="noreferrer" className="btn btn-secondary"><Icon name="external" size={16} /> Preview page</a>
      </PageHeader>
      <div className="card">
        <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-3">
          {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-t-lg px-4 py-2.5 text-sm transition-colors ${tab === t ? "border-b-2 border-green font-medium text-green" : "text-muted hover:text-green"}`}>{t}</button>)}
        </div>
        <div className="p-4 sm:p-6">
          {tab === "Top banner" && (
            <div className="grid max-w-3xl gap-4 md:grid-cols-[14rem_1fr]">
              <div><span className="label">Background photo</span><ImageUpload value={v.heroImage} onChange={(u: string) => setV({ ...v, heroImage: u })} /></div>
              <div className="space-y-3">{text("eyebrow", "Small label")}{text("title", "Headline")}{text("text", "Intro text", { area: true })}</div>
            </div>
          )}
          {tab === "Story sections" && (
            <ListEditor noun="section" titleKey="title" items={list("sections")} onChange={setList("sections")}
              blank={() => ({ layout: "image-right", eyebrow: "", title: "New section", text: "", image: "", buttonLabel: "", buttonHref: "" })}
              hint="Each section has its own photo and text. Pick a layout: photo left, photo right, a wide photo with centred text, or text only. Leave a blank line between paragraphs."
              fields={[
                { key: "image", label: "Photo", kind: "image" },
                { key: "layout", label: "Layout", kind: "select", options: [["image-right", "Photo on the right"], ["image-left", "Photo on the left"], ["full", "Wide photo, text below"], ["text", "Text only"]] },
                { key: "eyebrow", label: "Small label" },
                { key: "title", label: "Heading", span: true },
                { key: "text", label: "Text", kind: "textarea" },
                { key: "buttonLabel", label: "Button text (optional)" },
                { key: "buttonHref", label: "Button link", placeholder: "/products" },
              ]} />
          )}
          {tab === "Principles" && (
            <ListEditor noun="principle" titleKey="title" items={list("values")} onChange={setList("values")} blank={() => ({ icon: "leaf", title: "New principle", text: "" })}
              hint="Short icon cards, e.g. “Honest ingredients”. Hidden when empty."
              fields={[{ key: "icon", label: "Icon", kind: "select", options: [["leaf", "Leaf"], ["flask", "Flask"], ["shield", "Shield"], ["truck", "Truck"]] }, { key: "title", label: "Title" }, { key: "text", label: "Description", kind: "textarea" }]} />
          )}
          {tab === "Team" && (
            <ListEditor noun="person" titleKey="name" items={list("team")} onChange={setList("team")} blank={() => ({ name: "New person", role: "", image: "" })}
              hint="Portrait photos work best (4:5). Hidden when empty."
              fields={[{ key: "image", label: "Photo", kind: "image" }, { key: "name", label: "Name" }, { key: "role", label: "Role" }]} />
          )}
          {tab === "Closing banner" && (
            <div className="grid max-w-2xl gap-4">{text("ctaTitle", "Heading (leave empty to hide the banner)")}{text("ctaText", "Text", { area: true })}<div className="grid gap-4 sm:grid-cols-2">{text("ctaLabel", "Button text")}{text("ctaHref", "Button link", { ph: "/products" })}</div></div>
          )}
        </div>
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 rounded-b-2xl border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
          {msg && <Notice tone={msg.t}>{msg.m}</Notice>}
        </div>
      </div>
    </>
  );
}
