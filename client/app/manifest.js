export default function manifest() {
  return {
    name: "Sahayog AI",
    short_name: "Sahayog",
    description: "AI Assisted Community Crisis Intelligence Platform for Nepal",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f8fafc",
    theme_color: "#006ec5",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Report Crisis",
        short_name: "Report",
        description: "Quickly report a disaster or emergency",
        url: "/citizen/report",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Safety Alerts",
        short_name: "Alerts",
        description: "View active community safety alerts",
        url: "/alerts",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
