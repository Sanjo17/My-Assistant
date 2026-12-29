import type { MetadataRoute } from "next";

// Required with `output: "export"` - the manifest is written to a file at build time.
export const dynamic = "force-static";

// Generated at build time as /manifest.webmanifest and linked from every
// page automatically. Colours match the calm dark theme in globals.css.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Memora",
    short_name: "Memora",
    description:
      "Your money, reminders, meals and vehicles in one calm, offline-first app.",
    start_url: "/root/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#121417",
    theme_color: "#121417",
    categories: ["finance", "productivity", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Add transaction", url: "/root/transaction", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Reminders", url: "/root/reminder", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Garage", url: "/root/garage", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
