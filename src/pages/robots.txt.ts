import type { APIRoute } from "astro";
export const GET: APIRoute = ({ site }) => {
  const base = String(site || "https://fossick.co.nz").replace(/\/$/, "");
  return new Response(`User-agent: *\nAllow: /\nDisallow: /check/\nSitemap: ${base}/sitemap-index.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
