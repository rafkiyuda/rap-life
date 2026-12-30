import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "rap-life",
    short_name: "rap-life",
    description: "Bulking, skincare, budget. Satu tempat.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f2ef",
    theme_color: "#f2f2ef",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
