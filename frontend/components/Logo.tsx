import Image from "next/image";
import Link from "next/link";
import { BRAND_NAME } from "@/app/constants";

/** Original logo on cream, cream silhouette on dark green. */
export default function Logo({
  variant = "original",
  height = 44,
}: {
  variant?: "original" | "cream";
  height?: number;
}) {
  const src =
    variant === "cream" ? "/brand/gopal-logo-cream.png" : "/brand/gopal-logo.png";
  return (
    <Link href="/" aria-label={`${BRAND_NAME} home`} className="inline-flex">
      <Image
        src={src}
        alt={BRAND_NAME}
        width={Math.round((height * 552) / 312)}
        height={height}
        priority
        style={{ height, width: "auto" }}
      />
    </Link>
  );
}
