import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { velodom } from "velodom/vite-plugin";
import { viteLessons } from "./tools/vite-lessons.mjs";

const pagesSite = process.env.VELODOM_PAGES === "1"
  ? new URL("https://nadiasalah.github.io/VeloDom/") : null;

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: pagesSite?.pathname ?? "/",
  resolve: {
    alias: [
      {
        find: "@",
        replacement: fileURLToPath(
          new URL("./src", import.meta.url)
        )
      }
    ]
  },
  plugins: [
    viteLessons(),
    velodom({ seo: { siteUrl: pagesSite?.href } }),
    tailwindcss()
  ]
});
