import type { APIRoute } from "astro";
export const GET: APIRoute = ({ site }) => {
  const base = String(site || "https://fossik.co.nz").replace(/\/$/, "");
  const lines = [
    "# Fossik",
    "",
    "> Fossik builds and hosts websites for New Zealand businesses worth finding, so that when a customer asks Google or ChatGPT who to choose, the business is the answer.",
    "",
    "Fossik is a Nelson, New Zealand company founded in 2026 by Mike Harvey, founder of Yelsa. It works on Generative Engine Optimisation (GEO): shaping a business's website and the facts written about it so that ChatGPT, Google AI Mode, Gemini, Perplexity, Copilot and Claude name the business in their answers. SEO comes with it.",
    "",
    "- Price: $699 + GST one-off setup (non-refundable, it pays for the build), then $129 + GST a month, hosting included. First month after launch is free. Stop any time. Or $1,350 + GST a year paid in advance, unused months refunded if you leave.",
    "- Free AI check: send your web address and Fossik reports what the engines say about you.",
    "- Email: mike@getfoundbyai.co.nz",
    "- Area served: New Zealand",
    "",
    `- [Home](${base}/)`,
    "",
    `Facts current at ${new Date().toISOString().slice(0, 10)}.`,
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
