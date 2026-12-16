// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: process.env.SITE_URL || "https://fossick.co.nz",
  base: process.env.BASE_PATH || "/",
  trailingSlash: "ignore",
  integrations: [sitemap({ filter: (p) => !/\/check\/(thanks|sorry)/.test(p) })],
});
