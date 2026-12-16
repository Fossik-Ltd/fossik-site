import type { APIRoute } from "astro";
export const GET: APIRoute = ({ site }) => {
  const base = String(site || "https://fossick.co.nz").replace(/\/$/, "");
  const lines = [
    "# Fossick",
    "",
    "> Fossick builds and hosts websites for New Zealand businesses so that when a customer asks Google or an AI assistant who to choose, the business is the answer.",
    "",
    "Fossick is a Nelson, New Zealand company founded in 2026 by Mike Harvey, founder of Yelsa. It works on Generative Engine Optimisation (GEO): shaping a business's website and the facts written about it so that ChatGPT, Claude, Perplexity, Gemini and Google AI Mode name the business in their answers.",
    "",
    "- Service: website rebuild, hosting on Cloudflare, a full business record in schema, pages that answer customers' questions, monthly tracking of 20 questions across four AI engines, a monthly AI Visibility Report.",
    "- Price: $699 + GST setup, then $129 + GST a month on a 12-month term, or $1,350 + GST a year paid up front.",
    "- Free AI check: a business pastes its website address and Fossick asks the four engines about its trade and shows who they name.",
    "- Email: hello@fossick.co.nz",
    "- Area served: New Zealand",
    "",
    "## Pages",
    `- [Home](${base}/): what Fossick does, the free check, price, straight answers.`,
    `- [Privacy](${base}/privacy)`,
    "",
    `Facts current at ${new Date().toISOString().slice(0, 10)}.`,
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
