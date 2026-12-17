/** Plain-text bodies with light formatting: "## Heading", "- bullet", blank line = paragraph. Never renders HTML. */
export default function RichText({ text, size = "sm", className = "" }: { text: string; size?: "sm" | "lg"; className?: string }) {
  const body = size === "lg" ? "text-[1.0625rem] leading-[1.85]" : "text-sm leading-relaxed";
  return (
    <div className={`${body} font-light ${className}`}>
      {text.split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n").filter(Boolean);
        const bullets = lines.length > 0 && lines.every((l) => l.startsWith("- "));
        if (bullets) return <ul key={i} className="my-5 space-y-2">{lines.map((l, j) => <li key={j} className="flex gap-3"><span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-gold" /><span>{l.slice(2)}</span></li>)}</ul>;
        return lines.map((l, j) =>
          l.startsWith("## ") ? <h2 key={`${i}-${j}`} className="mb-3 mt-10 font-serif text-2xl font-normal text-green md:text-3xl">{l.slice(3)}</h2>
          : l.startsWith("- ") ? <p key={`${i}-${j}`} className="flex gap-3"><span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-gold" /><span>{l.slice(2)}</span></p>
          : <p key={`${i}-${j}`} className="my-4">{l}</p>);
      })}
    </div>
  );
}
