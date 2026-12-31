import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { velodom } from "velodom/vite-plugin";
import { viteLessons } from "./tools/vite-lessons.mjs";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: process.env.VELODOM_PAGES === "1" ? "/VeloDom/" : "/",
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
  server: {
    historyApiFallback: true
  },
  plugins: [
    viteLessons(),
    velodom(),
    tailwindcss()
  ]
});
