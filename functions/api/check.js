// Cloudflare Pages Function: receives the free-check form (plain HTML POST)
// and emails it to Fossick through Resend.
//
// Pages project -> Settings -> Environment variables:
//   RESEND_API_KEY  sending-only key for the fossick.co.nz domain
//   CHECK_TO        the Fossick inbox that receives requests
//   CHECK_FROM      defaults to checks@fossick.co.nz
//
// Redirects to /check/thanks on success and /check/sorry when sending fails.

const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  const back = (p) => Response.redirect(`${url.origin}${p}`, 303);
  let form;
  try { form = await request.formData(); } catch { return back("/check/sorry"); }
  if (form.get("website")) return back("/check/thanks"); // honeypot

  const site = String(form.get("site") || "").trim().slice(0, 300);
  const name = String(form.get("name") || "").trim().slice(0, 120);
  const email = String(form.get("email") || "").trim().slice(0, 200);
  if (!site || !email) return back("/check/sorry");
  if (!env.RESEND_API_KEY || !env.CHECK_TO) return back("/check/sorry");

  const text = [`Free check requested`, ``, `Website: ${site}`, `Name: ${name}`, `Email: ${email}`, ``, `Sent from ${url.origin}`].join("\n");
  const html = `<p><strong>Free check requested</strong></p><p>Website: ${esc(site)}<br>Name: ${esc(name)}<br>Email: ${esc(email)}</p><p style="color:#666;font-size:12px">Sent from ${esc(url.origin)}</p>`;
  const payload = {
    from: env.CHECK_FROM || "checks@fossick.co.nz",
    to: [env.CHECK_TO],
    reply_to: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : undefined,
    subject: `Free check: ${site}`,
    text, html,
  };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return back("/check/sorry");
  } catch { return back("/check/sorry"); }
  return back("/check/thanks");
}

export function onRequestGet() {
  return new Response("Use the form on the home page", { status: 405, headers: { Allow: "POST" } });
}
