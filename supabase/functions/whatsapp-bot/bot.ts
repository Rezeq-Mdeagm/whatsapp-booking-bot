// WhatsApp booking bot for Supabase Edge Functions. No dependencies.
// Settings: WHATSAPP_TOKEN, META_APP_SECRET, VERIFY_TOKEN. Optional: GRAPH_VERSION.
type Env = (k: string) => string | undefined;
type Row = { id: string; title: string; description?: string };
const LOCALE: any = { he: "he-IL", ar: "ar-u-nu-latn", en: "en-GB", ru: "ru-RU" };
const w = (he: string, ar: string, en: string, ru: string) => ({ he, ar, en, ru });
const T: any = {
  hi: w("שלום, הגעתם אל {b}. איך אפשר לעזור?", "مرحبًا، هنا {b}. كيف يمكننا المساعدة؟", "Hi, this is {b}. How can we help?", "Здравствуйте, это {b}. Чем можем помочь?"),
  pick: w("בחירה", "اختيار", "Choose", "Выбрать"),
  book: w("קביעת תור", "حجز موعد", "Book a time", "Записаться"),
  price: w("מחירים", "الأسعار", "Prices", "Цены"),
  hours: w("שעות וכתובת", "الساعات والعنوان", "Hours and address", "Часы и адрес"),
  cancel: w("ביטול תור", "إلغاء حجز", "Cancel a booking", "Отменить запись"),
  human: w("מעבר לנציג", "التحدث مع موظف", "Talk to a person", "Связаться с нами"),
  menu: w("תפריט ראשי", "القائمة الرئيسية", "Main menu", "Главное меню"),
  service: w("מה תרצו להזמין?", "ماذا تودون أن تحجزوا؟", "What would you like to book?", "Что вас интересует?"),
  day: w("איזה יום מתאים לכם?", "أي يوم يناسبكم؟", "Which day suits you?", "Какой день вам удобен?"),
  time: w("אלה השעות הפנויות ב{d}:", "هذه الأوقات المتاحة {d}:", "These times are free on {d}:", "Свободное время, {d}:"),
  later: w("שעות מאוחרות יותר", "أوقات لاحقة", "Later times", "Позже"),
  none: w("אין כרגע שעות פנויות. נציג יחזור אליכם.", "لا توجد مواعيد متاحة حاليًا. سيتواصل معكم أحد الموظفين.", "There are no free times right now. A person will get back to you.", "Сейчас нет свободного времени. Мы свяжемся с вами."),
  taken: w("השעה הזו כבר לא פנויה. בחרו מועד אחר.", "هذا الموعد لم يعد متاحًا. اختاروا موعدًا آخر.", "That time is no longer free. Please choose another.", "Это время уже занято. Выберите другое."),
  limit: w("כבר יש לכם 3 תורים קרובים. כדי לקבוע עוד, בטלו אחד או פנו לנציג.", "لديكم 3 حجوزات قادمة. لحجز إضافي، ألغوا أحدها أو تحدثوا مع موظف.", "You already have 3 upcoming bookings. To add another, cancel one or talk to a person.", "У вас уже 3 записи. Чтобы добавить ещё, отмените одну или свяжитесь с нами."),
  ok: w("נקבע, {n}.\n{s}\n{d}, {t}\n{a}", "تم الحجز، {n}.\n{s}\n{d}، {t}\n{a}", "Booked, {n}.\n{s}\n{d}, {t}\n{a}", "Вы записаны, {n}.\n{s}\n{d}, {t}\n{a}"),
  which: w("איזה תור לבטל?", "أي حجز تريدون إلغاءه؟", "Which booking should we cancel?", "Какую запись отменить?"),
  gone: w("התור בוטל.", "أُلغي الحجز.", "Your booking is cancelled.", "Запись отменена."),
  nothing: w("לא מצאנו תור קרוב לביטול.", "لم نجد حجزًا قادمًا لإلغائه.", "We could not find an upcoming booking to cancel.", "Предстоящих записей не найдено."),
  wait: w("תודה. נציג של {b} יחזור אליכם בקרוב.", "شكرًا. سيتواصل معكم أحد من {b} قريبًا.", "Thanks. Someone from {b} will get back to you soon.", "Спасибо. Сотрудник {b} скоро свяжется с вами."),
  huh: w("לא הבנתי. בחרו אחת מהאפשרויות:", "لم أفهم. اختاروا أحد الخيارات:", "I did not get that. Please choose one of these:", "Не совсем понял. Выберите вариант:"),
  open: w("פתוח", "مفتوح", "Open", "Открыто"), min: w("דק׳", "دقيقة", "min", "мин"),
  oNew: w("תור חדש", "حجز جديد", "New booking", "Новая запись"),
  oGone: w("תור בוטל", "حجز ملغى", "Booking cancelled", "Запись отменена"),
  oHuman: w("לקוח מבקש שיחזרו אליו", "زبون يطلب التواصل معه", "A customer wants a reply", "Клиент ждёт ответа"),
  oList: w("תורים קרובים", "الحجوزات القادمة", "Upcoming bookings", "Предстоящие записи"),
  oNone: w("אין תורים קרובים.", "لا توجد حجوزات قادمة.", "No upcoming bookings.", "Предстоящих записей нет."),
};
const RX: [string, RegExp][] = [
  ["cancel", /cancel|בטל|ביטול|إلغاء|الغاء|ألغ|الغي|отмен/i],
  ["price", /price|cost|how much|מחיר|כמה (זה )?עולה|עלות|سعر|أسعار|اسعار|بكم|كم|цен|стоит|стоимост|сколько/i],
  ["human", /person|human|agent|נציג|בן אדם|موظف|شخص|человек|оператор|менеджер/i],
  ["book", /book|appointment|schedule|reserv|תור|לקבוע|להזמין|פגישה|حجز|موعد|запис|заброн/i],
  ["hours", /hour|open|address|where|שעות|פתוח|כתובת|איפה|ساعات|مفتوح|عنوان|وين|أين|часы|открыт|адрес|где/i],
];
const OWNER = /^(bookings|list|תורים|حجوزات|مواعيد|записи)$/i;
const HELLO = /^(hi|hello|hey|start|menu|שלום|היי|הי|תפריט|مرحبا|مرحبًا|السلام|اهلا|أهلا|привет|здравств|добр|меню)/i;
const hm = (m: number) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const cut = (s: string, n: number) => [...s].length > n ? [...s].slice(0, n - 1).join("") + "…" : s;
const tr = (o: any, l: string): string => o?.[l] || o?.he || o?.en || Object.values(o ?? {})[0] || "";
const noon = (d: string) => new Date(d + "T12:00:00Z");
const fmt = (d: string, l: string) => new Intl.DateTimeFormat(LOCALE[l], { weekday: "long", day: "numeric", month: "numeric", timeZone: "UTC" }).format(noon(d)).replace(/\u200f/g, "");
const detect = (s: string) => /[\u0590-\u05ff]/.test(s) ? "he" : /[\u0600-\u06ff]/.test(s) ? "ar" : /[\u0400-\u04ff]/.test(s) ? "ru" : /[a-z]{2}/i.test(s) ? "en" : null;

export function makeBot(env: Env, now = () => new Date()) {
  const need = (k: string) => { const v = env(k); if (!v) throw new Error("Missing setting " + k); return v; };

  async function db(path: string, method = "GET", body?: unknown, prefer = "return=representation") {
    const k = env("SUPABASE_SERVICE_ROLE_KEY") ?? JSON.parse(need("SUPABASE_SECRET_KEYS")).default;
    const r = await fetch(`${need("SUPABASE_URL")}/rest/v1/${path}`, {
      method, headers: { apikey: k, Authorization: `Bearer ${k}`, "Content-Type": "application/json", Prefer: prefer },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const t = await r.text(), j = t ? JSON.parse(t) : null;
    if (!r.ok) throw Object.assign(new Error("Database: " + (j?.message ?? r.status)), { code: j?.code });
    return j;
  }
  async function post(biz: any, to: string, msg: any) {
    const r = await fetch(`https://graph.facebook.com/${env("GRAPH_VERSION") ?? "v23.0"}/${biz.phone_number_id}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${need("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...msg }),
    });
    if (!r.ok) throw new Error(`WhatsApp ${r.status}: ${(await r.text()).slice(0, 300)}`);
  }
  const text = (biz: any, to: string, body: string) => post(biz, to, { type: "text", text: { body: cut(body, 4000) } });
  // Up to 3 short choices become buttons. More become a list, which WhatsApp limits to 10 rows.
  function ask(biz: any, to: string, l: string, body: string, rows: Row[]) {
    const b = { text: cut(body, 1000) };
    if (rows.length <= 3 && rows.every((r) => !r.description && [...r.title].length <= 20))
      return post(biz, to, { type: "interactive", interactive: { type: "button", body: b, action: { buttons: rows.map((r) => ({ type: "reply", reply: { id: r.id, title: r.title } })) } } });
    const list = rows.slice(0, 10).map((r) => ({ id: r.id, title: cut(r.title, 24), ...(r.description ? { description: cut(r.description, 72) } : {}) }));
    return post(biz, to, { type: "interactive", interactive: { type: "list", body: b, action: { button: T.pick[l], sections: [{ title: T.pick[l], rows: list }] } } });
  }

  function clock(tz: string) {
    const p: any = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now()).map((x) => [x.type, x.value]));
    return { today: `${p.year}-${p.month}-${p.day}`, mins: +p.hour * 60 + +p.minute };
  }
  function openDays(biz: any) {
    const out: string[] = [], a = +noon(clock(biz.timezone).today);
    for (let i = 0; i < 21; i++) { const d = new Date(a + i * 864e5); if (!biz.closed_days.includes(d.getUTCDay())) out.push(d.toISOString().slice(0, 10)); }
    return out;
  }
  const booked = (biz: any, extra = ""): Promise<any[]> => db(`wa_bookings?business_id=eq.${biz.id}&status=eq.booked&day=gte.${clock(biz.timezone).today}${extra}&order=day,start_min`);
  const upcoming = async (biz: any, extra = "") => { const c = clock(biz.timezone); return (await booked(biz, extra)).filter((b) => b.day > c.today || b.start_min > c.mins); };
  function free(biz: any, all: any[], d: string, len: number) {
    const c = clock(biz.timezone), out: number[] = [], bs = all.filter((b) => b.day === d);
    for (let x = biz.opens; x + len <= biz.closes; x += len <= 30 ? 30 : 60)
      if ((d > c.today || x > c.mins) && !bs.some((b) => x < b.end_min && b.start_min < x + len)) out.push(x);
    return out;
  }

  async function handle(biz: any, m: any, profile: string) {
    const from: string = m.from, mine = `&phone=eq.${from}`;
    const tap: string | undefined = m.interactive?.list_reply?.id ?? m.interactive?.button_reply?.id;
    const said: string = (m.text?.body ?? "").trim();
    const old = (await db(`wa_chats?business_id=eq.${biz.id}${mine}`))[0];
    const l: string = (!tap && detect(said)) || old?.lang || biz.default_lang;
    const name = cut((profile || old?.name || from).trim(), 60), b = tr(biz.name, l);
    await db("wa_chats?on_conflict=business_id,phone", "POST", { business_id: biz.id, phone: from, name, lang: l }, "resolution=merge-duplicates,return=minimal");

    const t = (k: string, v: any = {}): string => T[k][l].replace(/\{(\w)\}/g, (_: string, x: string) => v[x] ?? "");
    const row = (id: string): Row => ({ id, title: t(id) });
    const main = (body: string) => ask(biz, from, l, body, ["book", "price", "hours", "cancel", "human"].map(row));
    const flag = () => db(`wa_chats?business_id=eq.${biz.id}${mine}`, "PATCH", { needs_human: true }, "return=minimal");
    // WhatsApp delivers this only if the owner wrote to the bot in the last 24 hours, so a failure is normal.
    async function tellOwner(k: string, s: string) {
      const o = biz.owner_phone; if (!o || o === from) return;
      const ol = (await db(`wa_chats?business_id=eq.${biz.id}&phone=eq.${o}`))[0]?.lang ?? biz.default_lang;
      try { await text(biz, o, `${T[k][ol]}\n${s}\n${name}\nhttps://wa.me/${from}`); } catch (e) { console.warn("Owner not notified:", String(e)); }
    }
    const services = () => ask(biz, from, l, t("service"), [...biz.services.slice(0, 9).map((s: any, i: number) => ({
      id: `s:${i}`, title: tr(s.name, l), description: [s.price ? `₪${s.price}` : "", `${s.minutes} ${t("min")}`].filter(Boolean).join(" · "),
    })), row("menu")]);
    async function days(i: string, intro: string) {
      const s = biz.services[+i]; if (!s) return services();
      const all = await booked(biz), ds = openDays(biz).filter((d) => free(biz, all, d, s.minutes).length).slice(0, 7);
      if (!ds.length) { await flag(); await main(t("none")); return tellOwner("oHuman", tr(s.name, l)); }
      return ask(biz, from, l, intro, [...ds.map((d) => ({ id: `d:${i}:${d}`, title: fmt(d, l) })), row("menu")]);
    }

    async function act(id: string): Promise<unknown> {
      const [k, i, d, x] = id.split(":"), s = biz.services[+i];
      if (k === "book") return services();
      if (k === "s") return days(i, t("day"));
      if (k === "d" || k === "t") {
        if (!s) return services();
        if (!openDays(biz).includes(d)) return days(i, t("taken"));
        const f = free(biz, await booked(biz), d, s.minutes), title = tr(s.name, l);
        if (k === "d") {
          const g = f.filter((v) => v >= +(x || 0)); if (!g.length) return days(i, t("taken"));
          const show = g.length > 9 ? g.slice(0, 8) : g;
          return ask(biz, from, l, t("time", { d: fmt(d, l) }), [...show.map((v) => ({ id: `t:${i}:${d}:${v}`, title: hm(v) })), ...(g.length > 9 ? [{ id: `d:${i}:${d}:${g[8]}`, title: t("later") }] : []), row("menu")]);
        }
        if ((await upcoming(biz, mine)).length >= 3) return main(t("limit"));
        if (!f.includes(+x)) return days(i, t("taken"));
        try { await db("wa_bookings", "POST", { business_id: biz.id, phone: from, name, service: title, day: d, start_min: +x, end_min: +x + s.minutes }, "return=minimal"); }
        catch (e: any) { if (e.code === "23P01") return days(i, t("taken")); throw e; }
        await ask(biz, from, l, t("ok", { n: name, s: title, d: fmt(d, l), t: hm(+x), a: tr(biz.address, l) }), [row("cancel"), row("menu")]);
        return tellOwner("oNew", `${title}\n${d}, ${hm(+x)}`);
      }
      if (k === "cancel") {
        const own = await upcoming(biz, mine); if (!own.length) return main(t("nothing"));
        return ask(biz, from, l, t("which"), [...own.map((v) => ({ id: `x:${v.id}`, title: `${v.day.slice(8)}/${v.day.slice(5, 7)}, ${hm(v.start_min)}`, description: v.service })), row("menu")]);
      }
      if (k === "x" && /^\d+$/.test(i)) {
        const v = (await db(`wa_bookings?id=eq.${i}&business_id=eq.${biz.id}${mine}&status=eq.booked`, "PATCH", { status: "cancelled" }))[0];
        await main(t(v ? "gone" : "nothing"));
        return v && tellOwner("oGone", `${v.service}\n${v.day}, ${hm(v.start_min)}`);
      }
      if (k === "price") return main(biz.services.map((v: any) => tr(v.name, l) + (v.price ? `: ₪${v.price}` : "") + ` (${v.minutes} ${t("min")})`).join("\n"));
      if (k === "hours") {
        const wd = [0, 1, 2, 3, 4, 5, 6].filter((n) => !biz.closed_days.includes(n)).map((n) => new Intl.DateTimeFormat(LOCALE[l], { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 1, 1 + n)))).join(", ");
        return main(`${t("open")}: ${wd}\n${hm(biz.opens)}–${hm(biz.closes)}\n${tr(biz.address, l)}`);
      }
      if (k === "human") { await flag(); await text(biz, from, t("wait", { b })); return tellOwner("oHuman", said); }
      return main(t("hi", { b }));
    }
    if (tap) return act(tap);
    if (from === biz.owner_phone && OWNER.test(said)) {
      const list = await upcoming(biz), q = `wa_chats?business_id=eq.${biz.id}&needs_human=is.true`, waiting = await db(q);
      const a = list.length ? `${t("oList")}\n\n` + list.slice(0, 25).map((v) => `${v.day}, ${hm(v.start_min)}\n${v.name}, ${v.service}\nhttps://wa.me/${v.phone}`).join("\n\n") : t("oNone");
      await text(biz, from, a);
      if (waiting.length) {
        await text(biz, from, `${t("oHuman")}\n` + waiting.slice(0, 25).map((c: any) => `${c.name}: https://wa.me/${c.phone}`).join("\n"));
        for (const c of waiting.slice(0, 25)) await db(`wa_chats?business_id=eq.${biz.id}&phone=eq.${c.phone}`, "PATCH", { needs_human: false }, "return=minimal");
      }
      return;
    }
    const hit = RX.find((r) => r[1].test(said));
    return hit ? act(hit[0]) : main(!said || HELLO.test(said) ? t("hi", { b }) : t("huh"));
  }

  // Meta signs every call with the app secret. Anything unsigned is refused.
  async function signed(raw: string, head: string | null) {
    const e = new TextEncoder(), h = /^sha256=([0-9a-f]{64})$/.exec(head ?? "")?.[1];
    const k = await crypto.subtle.importKey("raw", e.encode(need("META_APP_SECRET")), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    return !!h && crypto.subtle.verify("HMAC", k, Uint8Array.from(h.match(/../g)!, (x) => parseInt(x, 16)), e.encode(raw));
  }
  return async (req: Request): Promise<Response> => {
    const q = new URL(req.url).searchParams;
    if (req.method === "GET") {
      const v = env("VERIFY_TOKEN"), ok = v && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === v;
      return ok ? new Response(q.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } }) : new Response("Forbidden", { status: 403 });
    }
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
    const raw = await req.text();
    try { if (!await signed(raw, req.headers.get("x-hub-signature-256"))) return new Response("Bad signature", { status: 401 }); }
    catch (e) { console.error(String(e)); return new Response("Not configured", { status: 503 }); }
    for (const en of JSON.parse(raw).entry ?? []) for (const ch of en.changes ?? []) for (const m of ch.value?.messages ?? []) {
      try {
        if (m.type === "reaction" || !/^\d+$/.test(m.from ?? "")) continue;
        const biz = (await db(`wa_businesses?phone_number_id=eq.${encodeURIComponent(ch.value.metadata.phone_number_id)}`))[0];
        if (!biz) { console.error("No business for this phone_number_id"); continue; }
        // Meta can deliver the same message twice.
        try { await db("wa_seen", "POST", { id: m.id }, "return=minimal"); } catch (e: any) { if (e.code === "23505") continue; throw e; }
        await handle(biz, m, ch.value.contacts?.find((c: any) => c.wa_id === m.from)?.profile?.name ?? "");
      } catch (e) { console.error("Message failed:", String(e)); }
    }
    return new Response("ok");
  };
}
