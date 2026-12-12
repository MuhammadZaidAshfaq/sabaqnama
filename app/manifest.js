// Makes Sabaqnama installable: "Add to Home screen" gives it its own icon and a full-screen window.
export default function manifest() {
  return {
    name: "Sabaqnama — find the questions that come back",
    short_name: "Sabaqnama",
    description:
      "Turns your past papers into a study plan: topics that repeat, practice questions and marking.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f5f0",
    theme_color: "#f6f5f0",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
