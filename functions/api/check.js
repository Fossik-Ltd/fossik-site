/**
 * fossik.co.nz/api/check: the free AI check form hands a business to the
 * engine room (Yelsa Admin, /api/internal/fossik/intake). The key lives in
 * the Pages project as FOSSIK_INTAKE_KEY; the browser never sees it.
 * Takes JSON from the page's script, or a plain form post without JS.
 */
const ADMIN = "https://admin.yelsa.co.nz/api/internal/fossik/intake";

import { demoFor } from "./peek.js";

export async function onRequestPost({ request, env }) {
  const type = request.headers.get("content-type") || "";
  let body = {};
  try {
    if (type.includes("application/json")) {
      body = await request.json();
    } else {
      const form = await request.formData();
      for (const [k, v] of form.entries()) body[k] = typeof v === "string" ? v : "";
    }
  } catch {
    return answer(request, { ok: false, error: "Bad request" }, 400);
  }
  // The hidden field only a machine fills in.
  if (body.company_site) return answer(request, { ok: true }, 200);
  // The demo addresses: the whole journey, nothing stored, nobody mailed.
  const demo = demoFor(body.website);
  if (demo) {
    const want = body.want === "copy" || body.want === "update" ? body.want : "";
    const lastReportAt = new Date(Date.now() - 9 * 24 * 3600 * 1000).toISOString();
    if (demo.known) return answer(request, { ok: true, known: true, want, lastReportAt, reportCount: 1, demo: true }, 200);
    return answer(request, { ok: true, known: false, want: "", lastReportAt: null, reportCount: 0, demo: true }, 200);
  }
  if (!env.FOSSIK_INTAKE_KEY) return answer(request, { ok: false, error: "The form is not switched on yet. Email hello@fossik.co.nz." }, 503);

  const ip = request.headers.get("cf-connecting-ip") || "";
  let res;
  try {
    res = await fetch(ADMIN, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.FOSSIK_INTAKE_KEY}`, "x-forwarded-for": ip },
      body: JSON.stringify({ website: body.website, name: body.name, email: body.email, business: body.business, phone: body.phone, trades: body.trades, city: body.city, notes: body.notes, want: body.want }),
    });
  } catch {
    return answer(request, { ok: false, error: "We could not reach the engine room. Email hello@fossik.co.nz." }, 502);
  }
  const data = await res.json().catch(() => ({ ok: false, error: "Something went wrong. Email hello@fossik.co.nz." }));
  return answer(request, { ok: Boolean(data.ok), error: data.error, known: Boolean(data.known), want: data.want || "", lastReportAt: data.lastReportAt || null, reportCount: data.reportCount || 0 }, res.ok ? 200 : res.status);
}

function answer(request, data, status) {
  const wantsJson = (request.headers.get("accept") || "").includes("application/json");
  if (wantsJson) return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  const url = new URL(request.url);
  url.pathname = "/";
  url.search = data.ok ? "?sent=1" : "?sent=0";
  url.hash = "check";
  return Response.redirect(url.toString(), 303);
}
