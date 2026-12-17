import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gopal Ayurvedic Center",
    short_name: "Gopal",
    description: "Authentic Ayurvedic products and consultations.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f3e8",
    theme_color: "#1f3d2b",
    icons: [{ src: "/icon.png", sizes: "any", type: "image/png" }, { src: "/apple-icon.png", sizes: "any", type: "image/png" }],
  };
}
