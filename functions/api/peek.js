/**
 * fossik.co.nz/api/peek?url=... : the "we found you" moment. Reads the
 * business's home page and hands back its name, one line and its town,
 * so the owner sees themselves before they give an email. Public, read
 * only, nothing stored.
 */
const TIMEOUT = 6000;

const KNOWN = "https://admin.yelsa.co.nz/api/internal/fossik/known";

/** Does the engine room already hold a report for this site? Read only; a
 *  miss or a slow answer just means "not known", the form carries on. */
async function known(env, site) {
  if (!env || !env.FOSSIK_INTAKE_KEY) return {};
  try {
    const res = await fetch(KNOWN + "?url=" + encodeURIComponent(site), { headers: { authorization: `Bearer ${env.FOSSIK_INTAKE_KEY}`, accept: "application/json" }, signal: AbortSignal.timeout(4000) });
    const d = await res.json();
    return d && d.ok && d.known ? { known: true, lastReportAt: d.lastReportAt || null, reportCount: d.reportCount || 1 } : {};
  } catch { return {}; }
}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url).searchParams.get("url") || "";
  const demo = demoFor(u);
  if (demo) return json({ ok: true, site: `https://${demo.host}`, host: demo.host, name: demo.name, line: demo.line, town: demo.town, trade: demo.trade, demo: true, ...(demo.known ? { known: true, lastReportAt: new Date(Date.now() - 9 * 24 * 3600 * 1000).toISOString(), reportCount: 1 } : {}) });
  const site = normalise(u);
  if (!site) return json({ ok: false, error: "That is not a web address. Type it like hubbers-flooring.co.nz." }, 400);
  let html = "";
  try {
    const res = await fetch(site, { redirect: "follow", signal: AbortSignal.timeout(TIMEOUT), headers: { "user-agent": "Mozilla/5.0 (compatible; Fossik check; +https://fossik.co.nz)", accept: "text/html" } });
    if (!res.ok) return json({ ok: false, error: `We could not open ${host(site)} (it answered ${res.status}).` }, 200);
    html = (await res.text()).slice(0, 2_500_000).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/gi, " ");
  } catch {
    return json({ ok: false, error: `We could not reach ${host(site)}. Check the address and send it again.` }, 200);
  }
  const meta = (names) => {
    for (const n of names) {
      const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']+)["']`, "i")) || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${n}["']`, "i"));
      if (m) return clean(m[1]);
    }
    return "";
  };
  const title = clean((html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "");
  const h1 = clean(((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "").replace(/<[^>]+>/g, " "));
  const words = host(site).split(".")[0].split(/[-_]/).filter((w) => w.length > 2);
  const generic = /^(home|homepage|welcome|welcome to .*|index|main|official site|official website)$/i;
  const segs = title.split(/\s[|\-–—:·]\s/).map((x) => x.trim()).filter((x) => x && !generic.test(x));
  const byDomain = segs.find((x) => words.some((w) => x.toLowerCase().replace(/\s/g, "").includes(w.toLowerCase())));
  let name = meta(["og:site_name"]) || byDomain || segs[segs.length - 1] || h1 || host(site);
  name = name.replace(/\s+/g, " ").trim() || host(site);
  const line = meta(["description", "og:description"]) || h1 || "";
  const text = html.replace(/<[^>]+>/g, " ");
  const towns = ["Auckland", "Wellington", "Christchurch", "Hamilton", "Tauranga", "Dunedin", "Nelson", "Richmond", "Blenheim", "Napier", "Hastings", "Palmerston North", "New Plymouth", "Whangarei", "Whangārei", "Rotorua", "Queenstown", "Invercargill", "Gisborne", "Timaru", "Taupo", "Taupō", "Kapiti", "Kāpiti", "Lower Hutt", "Upper Hutt", "Porirua", "Masterton", "Whanganui", "Motueka", "Ashburton", "Oamaru", "Greymouth", "Westport", "Picton", "Kaikoura", "Kaikōura", "Cambridge", "Te Awamutu", "Pukekohe", "Warkworth", "Orewa", "Thames", "Whakatane", "Whakatāne", "Levin", "Feilding", "Havelock North", "Wanaka", "Wānaka", "Cromwell", "Alexandra", "Gore", "Rangiora", "Rolleston", "Hokitika"];
  const found = {};
  for (const t of towns) { const c = (text.match(new RegExp(`\\b${t}\\b`, "g")) || []).length; if (c) found[t] = c; }
  const town = Object.entries(found).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  const TRADES = ["plumber", "builder", "building company", "home builder", "electrician", "roofer", "painter", "flooring", "carpet", "landscaper", "arborist", "mortgage adviser", "mortgage broker", "accountant", "lawyer", "dentist", "physio", "chiropractor", "vet", "real estate agent", "signwriter", "signage", "printer", "mechanic", "panel beater", "glazier", "tiler", "plasterer", "joiner", "cabinet maker", "kitchen", "bathroom", "architect", "surveyor", "drainlayer", "gasfitter", "locksmith", "cleaner", "florist", "cafe", "restaurant", "bakery", "butcher", "jeweller", "optometrist", "pharmacy", "hairdresser", "barber", "beauty", "gym", "personal trainer", "photographer", "wedding", "funeral", "removals", "storage", "fencing", "concrete", "excavation", "earthmoving", "scaffolding", "insulation", "heat pump", "solar", "pool", "spa", "curtains", "blinds", "furniture", "bed", "mattress"];
  const low = text.toLowerCase();
  const trade = TRADES.map((t) => [t, (low.match(new RegExp(`\\b${t}s?\\b`, "g")) || []).length]).filter((x) => x[1] >= 2).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  return json({ ok: true, site, host: host(site), name: name.slice(0, 80), line: line.slice(0, 160), town, trade, ...(await known(env, site)) });
}

function normalise(input) {
  const raw = String(input).trim();
  if (!raw || /\s/.test(raw)) return null;
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try { const u = new URL(withScheme); if (!u.hostname.includes(".")) return null; if (/fossik\.(co\.)?nz$|yelsa\.co\.nz$/.test(u.hostname)) return null; return `${u.protocol}//${u.hostname.toLowerCase()}${u.pathname === "/" ? "" : ""}`; } catch { return null; }
}
const host = (s) => { try { return new URL(s).hostname.replace(/^www\./, ""); } catch { return s; } };
const clean = (s) => String(s).replace(/&amp;/g, "&").replace(/&#0*39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const json = (data, status) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/**
 * Two addresses that walk the journey with nothing stored and nobody mailed
 * (Mike, 18 Dec 2026: "test words... pre-programmed in the back"):
 *   demo.fossik.co.nz   a first-time business
 *   again.fossik.co.nz  a business that already has a report
 */
export function demoFor(input) {
  const h = String(input || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  if (h === "demo.fossik.co.nz") return { host: h, name: "Harbour Lights Plumbing", line: "Plumbing, gas fitting and hot water, across Nelson and Tasman since 2009.", town: "Nelson", trade: "plumber", known: false };
  if (h === "again.fossik.co.nz") return { host: h, name: "Harbour Lights Plumbing", line: "Plumbing, gas fitting and hot water, across Nelson and Tasman since 2009.", town: "Nelson", trade: "plumber", known: true };
  return null;
}
