import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "rap-life",
    short_name: "rap-life",
    description: "Bulking, skincare, budget, lomba, to-do. Satu tempat.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f2f2ef",
    theme_color: "#f2f2ef",
    lang: "id",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "To-do", url: "/todo", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Kalender", url: "/kalender", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Budget", url: "/budget", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
