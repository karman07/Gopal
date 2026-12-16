import SmartImg from "@/components/ui/SmartImg";
import Image from "next/image";
import { imgUrl } from "@/lib/types";

/** Product photo, or a faint brand mark when the product has no photo yet. */
export default function ProductImage({ src, alt, className = "", fit = "contain" }: { src?: string; alt: string; className?: string; fit?: "contain" | "cover" }) {
  const url = imgUrl(src);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <SmartImg src={url} alt={alt} loading="lazy" className={`${fit === "cover" ? "object-cover" : "object-contain"} ${className}`} />;
  }
  return (
    <div role="img" aria-label={alt} className={`grid place-items-center ${className}`}>
      <Image src="/brand/gopal-logo.png" alt="" width={220} height={124} className="h-auto w-3/5 opacity-25 grayscale-[30%]" />
    </div>
  );
}
