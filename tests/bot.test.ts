// Simulated database and simulated WhatsApp. Nothing leaves this machine.
import assert from "node:assert";
import { createHmac } from "node:crypto";
import { makeBot } from "../supabase/functions/whatsapp-bot/bot.ts";
const n = (he: string, ar: string, en: string, ru: string) => ({ he, ar, en, ru });
const D: any = {
  wa_businesses: [{ id: 1, phone_number_id: "PN1", owner_phone: "972500000009", name: n("סטודיו נועה", "ستوديو نوعا", "Studio Noa", "Студия Ноа"), address: n("הרצל 12", "شارع هرتسل 12", "12 Herzl St", "ул. Герцля, 12"), services: [{ name: n("תספורת", "قص شعر", "Haircut", "Стрижка"), price: 120, minutes: 30 }, { name: n("צבע", "صبغة", "Colour", "Окрашивание"), price: 280, minutes: 90 }], opens: 540, closes: 1140, closed_days: [6], default_lang: "he", timezone: "Asia/Jerusalem" }],
  wa_chats: [], wa_bookings: [], wa_seen: [],
};
let sent: any[] = [], id = 1, race = false;
const J = (b: any, s = 200) => new Response(b === null ? "" : JSON.stringify(b), { status: s });
globalThis.fetch = (async (u: string, o: any = {}) => {
  const url = new URL(u), body = o.body ? JSON.parse(o.body) : null;
  if (url.host === "graph.facebook.com") {
    const i = body.interactive, rows = i?.action.sections?.[0].rows ?? i?.action.buttons?.map((b: any) => b.reply) ?? [];
    assert(rows.length <= 10); for (const r of rows) assert([...r.title].length <= (i.type === "button" ? 20 : 24) && r.title);
    assert.equal(new Set(rows.map((r: any) => r.id)).size, rows.length); if (i?.type === "list") assert([...i.action.button].length <= 20);
    sent.push({ to: body.to, body: body.text?.body ?? i.body.text, rows }); return J({});
  }
  const tb = url.pathname.split("/").pop()!, test = (r: any) => [...url.searchParams].every(([k, v]) => {
    if (k === "order" || k === "on_conflict") return true; const [op, ...z] = v.split("."), a = z.join(".");
    return op === "eq" ? String(r[k]) === a : op === "gte" ? r[k] >= a : op === "is" ? String(r[k]) === a : assert.fail(v);
  });
  if (o.method === "POST") {
    if (tb === "wa_seen" && D.wa_seen.some((r: any) => r.id === body.id)) return J({ code: "23505" }, 409);
    if (tb === "wa_chats") { const c = D.wa_chats.find((r: any) => r.phone === body.phone); if (c) { Object.assign(c, body); return J(null, 201); } body.needs_human = false; }
    if (tb === "wa_bookings") { if (race || D[tb].some((r: any) => r.status === "booked" && r.day === body.day && r.start_min < body.end_min && body.start_min < r.end_min)) return J({ code: "23P01" }, 409); body.id = id++; body.status = "booked"; }
    D[tb].push(body); return J(null, 201);
  }
  const hit = D[tb].filter(test); if (o.method === "PATCH") hit.forEach((r: any) => Object.assign(r, body));
  return J(structuredClone(hit).sort((a: any, b: any) => (a.day ?? "").localeCompare(b.day ?? "") || a.start_min - b.start_min));
}) as any;
const S: any = { SUPABASE_URL: "http://db", SUPABASE_SERVICE_ROLE_KEY: "k", META_APP_SECRET: "sec", VERIFY_TOKEN: "v", WHATSAPP_TOKEN: "t" };
const bot = makeBot((k) => S[k], () => new Date("2026-12-22T08:10:00Z")); // Tuesday 10:10 in Israel
let mid = 1;
async function push(from: string, m: any, sig?: string, mm = "m" + mid++) {
  sent = []; const raw = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: "PN1" }, contacts: [{ wa_id: from, profile: { name: "Lina" } }], messages: [{ from, id: mm, ...m }] } }] }] });
  return bot(new Request("http://x", { method: "POST", body: raw, headers: { "x-hub-signature-256": sig ?? "sha256=" + createHmac("sha256", "sec").update(raw).digest("hex") } }));
}
const say = (f: string, body: string) => push(f, { type: "text", text: { body } });
const tap = async (f: string, i: number) => { const r = sent.find((s) => s.to === f).rows.at(i); await push(f, { type: "interactive", interactive: { list_reply: r } }); return r; };
const A = "972500000001", O = "972500000009";
assert.equal((await push(A, { type: "text", text: { body: "hi" } }, "sha256=" + "0".repeat(64))).status, 401); assert(!sent.length);
assert.equal(await (await bot(new Request("http://x?hub.mode=subscribe&hub.verify_token=v&hub.challenge=77"))).text(), "77");
assert.equal((await bot(new Request("http://x?hub.mode=subscribe&hub.verify_token=no&hub.challenge=77"))).status, 403);
for (const [i, [hello, ask]] of [["שלום", "אפשר לקבוע תור?"], ["مرحبا", "أريد حجز موعد"], ["Hello", "book please"], ["Привет", "хочу записаться"]].entries()) {
  const f = "97250000001" + i;
  await say(f, hello); console.log(sent[0].body); await say(f, ask); await tap(f, 0); assert.equal(sent[0].rows.length, 8);
  await tap(f, 0); const first = sent[0].rows[0].title; await tap(f, 0); console.log(first, "|", sent[0].body.replaceAll("\n", " / ")); assert.equal(sent[1].to, O);
}
assert.deepEqual(D.wa_bookings.map((b: any) => b.start_min), [630, 660, 690, 720]); // past times and taken times are not offered
const f = "972500000010"; await say(f, "לבטל"); await tap(f, 0); console.log(sent[0].body); assert.equal(D.wa_bookings[0].status, "cancelled");
await say(A, "book"); await tap(A, 0); await tap(A, 1); assert.equal(sent[0].rows.length, 10); await tap(A, 8); assert(sent[0].rows[0].title === "13:00");
race = true; await tap(A, 0); assert.match(sent[0].body, /no longer free/); race = false;
await push(A, { type: "interactive", interactive: { list_reply: { id: "x:2" } } }); assert.equal(D.wa_bookings[1].status, "booked"); // cannot cancel someone else's
for (const d of ["23", "24", "25"]) await push(A, { type: "interactive", interactive: { list_reply: { id: `t:0:2026-12-${d}:540` } } });
await push(A, { type: "interactive", interactive: { list_reply: { id: "t:0:2026-12-27:540" } } }); assert.match(sent[0].body, /already have 3/);
await push("972500000002", { type: "interactive", interactive: { list_reply: { id: "t:0:2026-12-26:540" } } }); assert(!D.wa_bookings.some((b: any) => b.day === "2026-12-26")); // closed Saturday
await push(A, { type: "text", text: { body: "hi" } }, undefined, "same"); assert(sent.length); await push(A, { type: "text", text: { body: "hi" } }, undefined, "same"); assert(!sent.length);
for (const [q, r] of [["сколько стоит?", /₪120/], ["what are your hours", /09:00–19:00/], ["blah blah", /did not get/]] as any) { await say(A, q); assert.match(sent[0].body, r); }
await say(A, "talk to a person"); assert.equal(sent.length, 2); await say(O, "bookings"); console.log(sent.map((s) => s.body).join("\n--\n").slice(0, 260)); assert.equal(sent.length, 2);
await push(A, { type: "audio" }); assert(sent.length === 1);
console.log("ALL PASSED");
