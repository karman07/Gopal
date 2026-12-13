import { ANNOUNCEMENT } from "@/app/constants";
import { getPublicSettings } from "@/lib/api";

export function AnnouncementBarStatic({ text = ANNOUNCEMENT }: { text?: string }) {
  return (
    <div className="bg-green-deep px-4 py-2 text-center text-[10px] font-medium uppercase tracking-[0.3em] text-cream">
      {text}
    </div>
  );
}

/** Text is editable in Admin > Homepage. */
export default async function AnnouncementBar() {
  const s = await getPublicSettings();
  return <AnnouncementBarStatic text={s?.homepage?.announcement || ANNOUNCEMENT} />;
}
