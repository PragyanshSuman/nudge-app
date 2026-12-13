// Nudge dashboard: plain JS, no build step.
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  reminders: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  watchers: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  memory: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h7M8 11h5"/>',
  status: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1 1"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1-1"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  plans: '<circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="9" r="2.2"/><path d="M6 7.2v9.6"/><path d="M18 11.2c0 4-6 3-11 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  branch: '<path d="M6 3v6a6 6 0 0 0 6 6h0"/><path d="M6 9a6 6 0 0 0 6 6"/><path d="M12 15h6M12 15l-6 6"/><circle cx="6" cy="3" r="1"/>',
  note: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const TABS = [
  { id: "home", label: "Home" },
  { id: "calendar", label: "Calendar" },
  { id: "reminders", label: "Reminders" },
  { id: "plans", label: "Plans" },
  { id: "watchers", label: "Watchers" },
  { id: "memory", label: "Memory" },
  { id: "status", label: "Status", desktopOnly: true },  // phones reach it from the top bar
];
const KIND_LABEL = { reminder: "Reminder", deadline: "Deadline", exam: "Exam", bill: "Bill", renewal: "Renewal", event: "Event" };

// "7d" -> "7 days", "3h" -> "3 hours", "@09:00" -> "9:00 AM on the day"
function leadText(leads) {
  const unit = { m: "minute", h: "hour", d: "day", w: "week" };
  const before = [], onDay = [];
  for (const l of leads) {
    const at = /^@(\d{1,2}):(\d{2})$/.exec(l);
    if (at) {
      const h = +at[1], ampm = h >= 12 ? "PM" : "AM";
      onDay.push(`${((h + 11) % 12) + 1}:${at[2]} ${ampm} on the day`);
      continue;
    }
    const m = /^(\d+)([mhdw])$/.exec(l);
    if (m) before.push(`${m[1]} ${unit[m[2]]}${m[1] === "1" ? "" : "s"}`);
  }
  const parts = [];
  if (before.length) parts.push(`${before.join(", ")} before`);
  parts.push(...onDay);
  parts.push("at the due time");
  return parts.join(" · ");
}

const state = { tab: "home", remStatus: "active", remKind: "all", facts: [], calMonth: null, calSel: null,
  nextUp: null, nextPing: null, planId: null, planSel: null, connectFrom: null, plan: null };

// ------------------------------------------------------------------ api
class AuthError extends Error {}
// In the phone/web app there is no server: window.NUDGE_LOCAL answers the same /api/* addresses on the device.
const LOCAL = () => window.NUDGE_LOCAL || null;
const noWatchers = () => Boolean(LOCAL()?.hidden?.includes("watchers"));

async function api(path, body) {
  if (LOCAL()) return LOCAL().api(path, body);
  const opts = { credentials: "same-origin", headers: {} };
  if (body !== undefined) {
    opts.method = "POST";
    opts.headers = { "Content-Type": "application/json", "X-Requested-With": "nudge" };
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  if (res.status === 401) { showLogin(); throw new AuthError("login required"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// a tiny buzz on phones that support it (Android); nothing elsewhere
const haptic = (ms = 12) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

let toastTimer;
function toast(html, action = null) {
  const t = $("#toast");
  t.innerHTML = String(html).replace(/\n/g, "<br>");   // server messages are escaped server-side
  if (action) {
    t.insertAdjacentHTML("beforeend", `<button class="toast-act" type="button">${esc(action.label)}</button>`);
    $(".toast-act", t).addEventListener("click", () => { t.classList.remove("show"); action.run(); });
  }
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), action ? 7000 : 3800);
}
const fail = (e) => { if (!(e instanceof AuthError)) toast(`⚠️ ${esc(e.message)}`); };

async function busy(btn, fn) {
  btn.disabled = true;
  try { return await fn(); } finally { btn.disabled = false; }
}

// ------------------------------------------------------------------ shell
function showLogin() { $("#app").hidden = true; $("#login").hidden = false; }

function buildNav() {
  const btn = (t) => `<button class="nav-btn" data-tab="${t.id}">${icon(t.id)}<span>${t.label}</span><span class="badge" hidden></span></button>`;
  $(".nav").innerHTML = TABS.map(btn).join("");
  $(".bottom-nav").innerHTML = TABS.filter((t) => !t.desktopOnly).map(btn).join("");
  $$(".nav-btn").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));
}

function go(tab, push = true) {
  state.tab = tab;
  document.body.dataset.tab = tab;  // lets the calendar use the full screen width
  $$(".tab").forEach((s) => (s.hidden = s.dataset.tab !== tab));
  $$(".nav-btn").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  const label = TABS.find((t) => t.id === tab).label;
  $("#page-title").textContent = label;
  $("#topbar-title").textContent = tab === "home" ? "Nudge" : label;
  if (push) history.replaceState(null, "", `#${tab}`);
  window.scrollTo({ top: 0 });
  load(tab);
}

function setBadge(tab, n) {
  $$(`.nav-btn[data-tab="${tab}"] .badge`).forEach((b) => { b.hidden = !n; b.textContent = n; });
}

const THEMES = ["auto", "light", "dark"];
function applyTheme(t) {
  if (t === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  $("#theme-btn").innerHTML = icon(t === "auto" ? "auto" : t === "light" ? "sun" : "moon");
  $("#theme-btn").title = `Theme: ${t}`;
  localStorage.setItem("nudge-theme", t);
}

// ------------------------------------------------------------------ composer
// One reusable "type anything" box. Everything goes through the same parser as Telegram,
// and nothing is saved until you press OK.
function makeComposer(slot, { placeholder, chips = [], prefix = null, onSaved }) {
  slot.innerHTML = `
    <div class="card composer">
      <div class="editing-tag" hidden><span>✏️ Editing — send a new time, <i>leads 3d 1d</i>, a URL, or the whole message</span>
        <button class="btn ghost sm" data-act="stop-edit">Stop</button></div>
      <form autocomplete="off">
        <input placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" enterkeyhint="send">
        <button class="icon-btn mic" type="button" title="Speak" aria-label="Speak" hidden>${icon("mic")}</button>
        <button class="btn primary" type="submit" aria-label="Send">${icon("send")}</button>
      </form>
      <div class="chips scroll-x" ${chips.length ? "" : "hidden"}></div>
      ${FEAT.commands ? '<button class="link-btn help-link" type="button">💡 What can I say?</button>' : ""}
      <div class="out"></div>
    </div>`;
  const form = $("form", slot), input = $("input", slot), out = $(".out", slot), tag = $(".editing-tag", slot);
  let editing = null;

  const setEditing = (pid) => {
    editing = pid;
    tag.hidden = !pid;
    if (pid) input.focus();
  };
  $("[data-act=stop-edit]", slot).addEventListener("click", () => setEditing(null));
  const fill = (text) => { input.value = text; input.focus(); input.setSelectionRange?.(text.length, text.length); };
  const setChips = (list) => {
    const box = $(".chips", slot);
    box.hidden = !list.length;
    box.innerHTML = list.map((c) => `<button class="chip suggest ${c.smart ? "smart" : ""}" type="button">${c.smart ? "✨ " : ""}${esc(c.text || c)}</button>`).join("");
    $$(".chip.suggest", box).forEach((b, n) => b.addEventListener("click", () => fill(list[n].text || list[n])));
  };
  setChips(chips);
  slot.composer = { fill, setChips };
  $(".help-link", slot)?.addEventListener("click", () => sayGuide(fill));

  const render = (r) => {
    setEditing(null);
    if (r.kind === "card") return renderPreview(r.preview);
    if (r.kind === "agenda") return renderAgenda(r);
    if (r.kind === "need_time") { out.innerHTML = `<div class="bubble">${r.html}</div>`; setEditing(r.pid); return; }
    out.innerHTML = `<div class="bubble ${r.kind === "hint" ? "hint" : ""}">${r.html}</div>`;
  };

  // "what do I have tomorrow?" -> a list you can tap into
  const renderAgenda = (r) => {
    let lastDay = null;
    const rows = r.rows.map((x) => {
      const head = r.multi_day && x.day !== lastDay ? `<div class="ans-day">${esc(x.day)}</div>` : "";
      lastDay = x.day;
      return `${head}<button type="button" class="ans-row k-${esc(x.kind)} ${x.overdue ? "late" : ""}" data-id="${x.id}" ${FEAT.detail ? "" : "disabled"}>
        <span class="ans-time">${esc(x.time)}</span><span class="ans-ico">${x.icon}</span>
        <span class="ans-title">${esc(x.title)}${x.recurring ? ' <span class="muted">🔁</span>' : ""}${x.priority ? " ⚡" : ""}</span>
        <span class="chip-rel ${x.overdue ? "late" : ""}">${esc(x.rel)}</span></button>`;
    }).join("");
    out.innerHTML = `<div class="answer-card ${r.empty ? "empty" : ""}">${r.html}${rows ? `<div class="ans-list">${rows}</div>` : ""}
      <button class="btn ghost sm ans-close" type="button" aria-label="Close">✕</button></div>`;
    $$(".ans-row[data-id]", out).forEach((b) => b.addEventListener("click", () => openItem(+b.dataset.id, () => { onSaved && onSaved(); })));
    $(".ans-close", out).addEventListener("click", () => { out.innerHTML = ""; });
  };

  // "done with rent", "move dentist to fri" -> confirm before anything changes
  const OPS = { done: ["✓", "Mark as done", "✓ Mark done"], cancel: ["🗑", "Delete", "🗑 Delete"],
    move: ["📅", "Move", "📅 Move it"], snooze: ["⏰", "Snooze", "⏰ Snooze"] };
  const renderCommand = (p) => {
    const [ico, label, okText] = OPS[p.op] || ["⚙️", "Change", "OK"];
    let body;
    if (!p.item) {
      body = `<div class="muted small" style="margin:8px 0">Which one do you mean?</div>
        <div class="pick-list">${p.choices.map((c) => `<button type="button" class="pick k-${esc(c.kind)}" data-pick="${c.id}">
          <span>${c.icon}</span><span><b>${esc(c.title)}</b><span class="muted small">${esc(c.when)}${c.plan ? ` · 🧭 ${esc(c.plan)}` : ""}</span></span></button>`).join("")}</div>
        <div class="preview-actions"><button class="btn ghost" data-act="discard">Cancel</button></div>`;
    } else {
      const it = p.item;
      const change = p.new_when ? `<div class="cmd-change"><span class="old">${esc(it.when)}</span><span class="arrow">→</span>
        <span class="new">${esc(p.new_when)} <span class="muted">(${esc(p.new_rel)})</span></span></div>` : "";
      const notes = [];
      if (it.recurring && p.op === "move") notes.push(`🔁 Repeats ${esc(it.repeat)}: the repeats follow the new time.`);
      if (it.recurring && p.op === "done") notes.push("🔁 Only this time is marked done; the next one stays.");
      if (it.plan && p.op === "move") notes.push(`🧭 In plan <b>${esc(it.plan)}</b>: later steps that would come before it move by the same amount.`);
      if (it.plan && p.op === "cancel") notes.push(`🧭 It leaves plan <b>${esc(it.plan)}</b>; the steps around it get connected.`);
      const okBtns = p.op === "cancel" && it.recurring
        ? '<button class="btn" data-act="ok" data-scope="once">Skip next only</button><button class="btn danger" data-act="ok" data-scope="all">Delete all repeats</button>'
        : `<button class="btn ${p.op === "cancel" ? "danger" : "primary"}" data-act="ok">${okText}</button>`;
      body = `<div class="cmd-item k-${esc(it.kind)}"><span class="cmd-ico">${it.icon}</span><div><b>${esc(it.title)}</b>
          ${p.new_when ? "" : `<div class="muted small">${esc(it.when)}${it.rel ? ` · ${esc(it.rel)}` : ""}</div>`}</div></div>
        ${change}${notes.map((n) => `<div class="cmd-note">${n}</div>`).join("")}
        <div class="preview-actions">${okBtns}<button class="btn ghost" data-act="discard">Cancel</button></div>`;
    }
    out.innerHTML = `<div class="preview cmd op-${esc(p.op)}"><div class="preview-head"><div class="preview-ico">${ico}</div>
      <div><div class="muted small">${esc(label)}</div><div class="preview-title">${p.item ? "Is this the one?" : `“${esc(p.query)}”`}</div></div></div>
      ${body}<div class="muted small" style="margin-top:8px">Understood on your device · no AI used</div></div>`;
    $$("[data-pick]", out).forEach((b) => b.addEventListener("click", () => busy(b, async () => {
      try { renderPreview((await api(`/api/pending/${p.pid}/pick`, { item_id: +b.dataset.pick })).preview); } catch (err) { fail(err); }
    })));
    $$("[data-act=ok]", out).forEach((b) => b.addEventListener("click", () => busy(b, async () => {
      try {
        const r = await api(`/api/pending/${p.pid}/ok`, { scope: b.dataset.scope || "all" });
        out.innerHTML = ""; input.value = "";
        const reload = () => { onSaved && onSaved(); };
        const undo = r.undo ? undoAction(r.undo, reload)
          : r.undo_item ? { label: "↩ Undo", run: async () => { try { const u = await markUndo(r.undo_item); if (u) { toast(u.message); reload(); } } catch (e) { fail(e); } } }
            : r.item_id && FEAT.detail ? { label: "Open", run: () => openItem(r.item_id, reload) } : null;
        toast(r.message, undo);
        haptic();
        reload();
      } catch (err) { fail(err); }
    })));
    $("[data-act=discard]", out).addEventListener("click", () => {
      out.innerHTML = ""; api(`/api/pending/${p.pid}/discard`, {}).catch(() => {});
    });
  };

  const renderPreview = (p) => {
    if (p.intent === "command") return renderCommand(p);
    const rows = [];
    if (p.intent === "reminder") {
      rows.push(["🕒", `${esc(p.due_text)} <span class="muted">(${esc(p.due_rel)})</span>${p.has_time ? "" : ' <span class="muted">· no time given</span>'}`]);
      if (p.recurrence) rows.push(["🔁", esc(p.recurrence)]);
      rows.push(["🔔", esc(leadText(p.leads))]);
      if (p.priority) rows.push(["⚡", `Nag mode: repeats every ${esc(p.nag_hours)}h until done`]);
    } else if (p.intent === "plan") {
      rows.push(["🧭", "Each step unlocks when the ones before it are done. Dated steps get reminders."]);
    } else if (p.intent === "fact") {
      if (p.due_text) rows.push(["📅", `${esc(p.due_text)}`], ["🔔", esc(leadText(p.leads))]);
      if (p.sensitive) rows.push(["🔒", "Sensitive: stays on your machine, never sent to cloud AI"]);
    } else {
      rows.push(["❓", esc(p.question)]);
      if (p.urls.length) p.urls.forEach((u) => rows.push(["🔗", `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>`]));
      else rows.push(["⚠️", "No pages found. Tap Edit and paste a URL."]);
      rows.push(["⏱", `Checked every ${esc(p.interval_hours)}h. AI is only used when a page changes in a relevant way.`]);
    }
    const head = p.intent === "fact" ? "🧠" : p.intent === "watch" ? "👀" : p.intent === "plan" ? "🧭" : p.icon;
    const title = p.intent === "watch" ? "Watch for" : p.intent === "fact" ? "Remember" : p.intent === "plan" ? "New plan" : (KIND_LABEL[p.kind] || "Reminder");
    const flow = p.intent === "plan" ? `<ol class="plan-flow">${p.stages.map((st, i) => `
      <li><span class="pf-n">${i + 1}</span><div class="pf-steps ${st.length > 1 ? "branch" : ""}">
        ${st.length > 1 ? '<span class="pf-par">side by side</span>' : ""}
        ${st.map((s) => `<div class="pf-step k-${esc(s.kind)}"><b>${esc(s.title)}</b><span class="muted small">${s.due_text ? `${esc(s.due_text)} · ${esc(s.due_rel)}` : "no date"}</span></div>`).join("")}
      </div></li>`).join("")}</ol>` : "";
    out.innerHTML = `
      <div class="preview">
        <div class="preview-head"><div class="preview-ico">${head}</div>
          <div><div class="muted small">${esc(title)}</div><div class="preview-title">${esc(p.intent === "watch" ? p.title : p.title)}</div></div></div>
        ${flow}
        <div class="preview-rows">${rows.map(([k, v]) => `<div><span class="k">${k}</span><span>${v}</span></div>`).join("")}</div>
        <div class="preview-actions">
          ${p.intent !== "watch" || p.urls.length ? '<button class="btn primary" data-act="ok">✓ Save</button>' : ""}
          <button class="btn" data-act="edit">Edit</button>
          ${p.intent === "reminder" ? `<button class="btn" data-act="nag">${p.priority ? "⚡ Nag off" : "⚡ Nag on"}</button>` : ""}
          <button class="btn ghost" data-act="discard">Cancel</button>
        </div>
        <div class="muted small" style="margin-top:8px">Understood by ${p.source === "llm" ? "AI" : "the fast parser"}</div>
      </div>`;
    const act = (name) => $(`[data-act=${name}]`, out);
    act("ok")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
      try {
        const r = await api(`/api/pending/${p.pid}/ok`, {});
        out.innerHTML = ""; input.value = "";
        toast(r.message, r.plan_id ? { label: "Open plan", run: () => openPlan(r.plan_id) } : null);
        onSaved && onSaved();
      } catch (err) { fail(err); }
    }));
    act("edit").addEventListener("click", () => { setEditing(p.pid); input.value = ""; });
    act("nag")?.addEventListener("click", async () => {
      try { renderPreview((await api(`/api/pending/${p.pid}/nag`, {})).preview); } catch (err) { fail(err); }
    });
    act("discard").addEventListener("click", async () => {
      out.innerHTML = ""; setEditing(null);
      api(`/api/pending/${p.pid}/discard`, {}).catch(() => {});
    });
  };

  // Only one request at a time: a second Enter / mic result while the first is still
  // running is ignored (each request can mean a web search + AI call).
  let inFlight = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || inFlight) return;
    inFlight = true;
    const btn = $("button[type=submit]", form);
    const isWatch = !editing && /^(tell me when|notify me when|let me know when|watch)\b/i.test(prefix ? prefix(text) : text);
    btn.disabled = true; input.disabled = true;
    out.innerHTML = `<div class="bubble hint working"><span class="spinner"></span>${isWatch
      ? "Searching for official pages… this can take up to a minute."
      : "Working on it…"}</div>`;
    try {
      let r;
      if (editing) r = await api(`/api/pending/${editing}/edit`, { text });
      else r = await api("/api/message", { text: prefix ? prefix(text) : text });
      input.value = "";
      render(r);
    } catch (err) {
      out.innerHTML = `<div class="bubble hint">⚠️ ${esc(err.message)}</div>`;
      fail(err);
    } finally {
      inFlight = false; btn.disabled = false; input.disabled = false;
    }
  });

  // Voice input where the browser supports it (Chrome / Edge / Android).
  // It only fills the box: you check the text and press Send yourself. (Android Chrome fires
  // results repeatedly while you speak; auto-sending each one created dozens of requests.)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $(".mic", slot);
  if (SR) {
    mic.hidden = false;
    let rec = null;
    mic.addEventListener("click", () => {
      if (rec) { rec.stop(); return; }
      rec = new SR();
      rec.lang = "en-IN"; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
      mic.classList.add("listening");
      rec.onresult = (ev) => {
        input.value = Array.from(ev.results).map((r) => r[0].transcript).join(" ").replace(/\s+/g, " ").trim();
      };
      const stop = () => { mic.classList.remove("listening"); rec = null; input.focus(); };
      rec.onend = stop;
      rec.onerror = stop;
      rec.start();
    });
  }
}

// ------------------------------------------------------------------ item rows
function itemRow(it, { compact = false, showDay = true } = {}) {
  const tags = [`<span class="tag k-${esc(it.kind)}"><span class="dot"></span>${esc(KIND_LABEL[it.kind] || it.kind)}</span>`];
  if (it.recurrence) tags.push(`<span class="tag">🔁 ${esc(it.recurrence)}</span>`);
  if (it.priority) tags.push('<span class="tag nag">⚡ Nag</span>');
  if (it.source === "watcher") tags.push('<span class="tag">👀 from a watcher</span>');
  if (it.plan_id) tags.push(planTag(it));
  const late = it.overdue && it.status === "active";
  const when = it.status === "done" ? `✓ Done${it.done_text ? ` · ${esc(it.done_text)}` : ""}`
    : it.due_at ? `${showDay ? `${esc(it.day)} · ` : ""}${esc(it.time)}` : "No date";
  const rel = it.status === "done" ? "" : `<span class="rel-chip ${late ? "late" : ""}">${esc(it.due_rel)}</span>`;
  return `
    <div class="row-wrap" data-id="${it.id}">
      <div class="row k-${esc(it.kind)} ${late ? "overdue" : ""} ${it.status === "done" ? "is-done" : ""}">
        <div class="ico">${it.icon}</div>
        <div class="body">
          <div class="title">${esc(it.title)}</div>
          <div class="meta"><span class="when">${when}</span>${rel}${compact ? "" : tags.join("")}</div>
          ${!compact && it.next_reminder && it.status === "active" ? `<div class="meta sub">🔔 next ping ${esc(it.next_reminder_rel)}</div>` : ""}
          ${it.done_note ? noteLine(it.done_note) : ""}
        </div>
        ${it.status === "active" ? `<div class="row-actions">
          <button class="done-btn" data-act="done" title="Mark done" aria-label="Mark done">${icon("check")}</button>
          <button class="more-btn" data-act="more" title="More" aria-label="More actions">⋯</button></div>`
        : it.status === "done" ? `<div class="row-actions">
          <button class="more-btn" data-act="note" title="${it.done_note ? "Edit note" : "Add a note"}" aria-label="${it.done_note ? "Edit note" : "Add a note"}">${icon("note")}</button>
          <button class="more-btn" data-act="undo" title="Not done yet" aria-label="Mark not done">${icon("undo")}</button></div>` : ""}
      </div>
    </div>`;
}

// Summary banner at the top of a tab: icon tile, one-line headline, and a few numbers.
function pageHead(sel, { icon: ico, title, sub, stats = [] }) {
  const el = $(sel);
  if (!el) return;
  el.innerHTML = `
    <div class="ph-ico">${ico}</div>
    <div class="ph-text"><div class="ph-title">${title}</div>${sub ? `<div class="ph-sub">${sub}</div>` : ""}</div>
    ${stats.length ? `<div class="ph-stats">${stats.map((x) => `<div class="ph-stat ${x.tone || ""}"><b>${esc(x.n)}</b><span>${esc(x.l)}</span></div>`).join("")}</div>` : ""}`;
}

const noteLine = (n) => `<div class="note-line"><span aria-hidden="true">📝</span><span>${esc(n)}</span></div>`;
const planTag = (it) => `<a class="tag plan-tag" href="#plans" data-plan="${it.plan_id}">🧭 ${esc(it.plan_title || "Plan")}</a>`;
const istYmdOf = (iso) => { const z = zoned(new Date(iso).getTime()); return ymd(z.y, z.mo, z.d); };

function bindItemRows(container, reload) {
  bindPlanTags(container);
  $$(".row-wrap", container).forEach((wrap) => {
    const id = wrap.dataset.id;
    const title = $(".title", wrap)?.textContent || "";
    $("[data-act=done]", wrap)?.addEventListener("click", async (e) => {
      await busy(e.currentTarget, async () => {
        try {
          const r = await markDone(id, {});
          if (!r) return;
          toast(r.message, { label: "📝 Add a note", run: () => noteSheet(id, title, "", reload, true) });
          reload();
        } catch (err) { fail(err); }
      });
    });
    $("[data-act=note]", wrap)?.addEventListener("click", () =>
      noteSheet(id, title, $(".note-line span:last-child", wrap)?.textContent || "", reload, true));
    $("[data-act=undo]", wrap)?.addEventListener("click", async () => {
      try { const r = await markUndo(id); if (r) { toast(r.message); reload(); } } catch (err) { fail(err); }
    });
    const row = $(".row", wrap);
    if (FEAT.swipe && row && $("[data-act=done]", wrap)) addSwipe(wrap, row, {
      right: async () => { const r = await markDone(id, {}); if (r) { haptic(20); toast(r.message, { label: "↩ Undo", run: async () => { try { const u = await markUndo(id); if (u) { toast(u.message); reload(); } } catch (e) { fail(e); } } }); reload(); } },
      left: async () => { const r = await api(`/api/items/${id}/snooze`, { minutes: 60 }); haptic(); toast(r.message); reload(); },
    });
    if (FEAT.detail && row && id) {
      row.classList.add("tappable");
      row.tabIndex = 0;
      row.setAttribute("role", "button");
      row.setAttribute("aria-label", `Open ${title}`);
      row.addEventListener("click", (e) => { if (!e.target.closest("button, a, input, textarea") && !row.dataset.swiped) openItem(id, reload); });
      row.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === row) { e.preventDefault(); openItem(id, reload); } });
    }
    $("[data-act=more]", wrap)?.addEventListener("click", () => {
      const open = $(".action-strip", wrap);
      if (open) { open.remove(); return; }
      const inPlan = $(".plan-tag", wrap)?.dataset.plan;
      wrap.insertAdjacentHTML("beforeend", `<div class="action-strip">
        <button class="btn sm" data-a="note">📝 Done with note</button>
        ${FEAT.edit ? '<button class="btn sm" data-a="edit">✏️ Edit</button>' : ""}
        <button class="btn sm" data-a="snooze1">⏰ 1 hour</button>
        <button class="btn sm" data-a="tomorrow">🌅 Tomorrow 9am</button>
        <button class="btn sm" data-a="plan">🧭 ${inPlan ? "Open plan" : "Add to plan"}</button>
        <button class="btn sm danger" data-a="cancel">Delete</button></div>`);
      const strip = $(".action-strip", wrap);
      const run = async (path, body) => { try { toast((await api(path, body)).message); reload(); } catch (err) { fail(err); } };
      $("[data-a=note]", strip).addEventListener("click", () => noteSheet(id, title, "", reload));
      $("[data-a=plan]", strip).addEventListener("click", () => (inPlan ? openPlan(+inPlan, +id) : addToPlanSheet(id, title, reload)));
      $("[data-a=snooze1]", strip).addEventListener("click", () => run(`/api/items/${id}/snooze`, { minutes: 60 }));
      $("[data-a=tomorrow]", strip).addEventListener("click", () => run(`/api/items/${id}/snooze`, { preset: "tomorrow" }));
      $("[data-a=edit]", strip)?.addEventListener("click", async () => { try { editSheet(await api(`/api/items/${id}`), reload); } catch (err) { fail(err); } });
      $("[data-a=cancel]", strip).addEventListener("click", async () => {
        if (FEAT.edit) { try { deleteItem(await api(`/api/items/${id}`), reload); } catch (err) { fail(err); } return; }
        if (confirm("Delete this reminder?")) run(`/api/items/${id}/cancel`, {});
      });
    });
  });
}

const empty = (big, text) => `<div class="card empty"><div class="big">${big}</div>${text}</div>`;


// ------------------------------------------------------------------ time (always India time)
// Dates are handled as "YYYY-MM-DD" strings in Asia/Kolkata; the browser's own zone never matters.
let TZ = "Asia/Kolkata";
let SKEW = 0;  // server clock minus this device's clock, ms
const nowMs = () => Date.now() + SKEW;
const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
const parseYmd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const addDays = (s, n) => { const t = parseYmd(s); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
const weekdayMon0 = (s) => (parseYmd(s).getUTCDay() + 6) % 7;
const fmtYmd = (s, opts) => parseYmd(s).toLocaleDateString("en-IN", { timeZone: "UTC", ...opts });
function zoned(ms = nowMs()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return { y: +parts.year, mo: +parts.month, d: +parts.day, h: +parts.hour, mi: +parts.minute, s: +parts.second };
}
const todayYmd = () => { const z = zoned(); return ymd(z.y, z.mo, z.d); };
function relDay(s) {
  const n = dayDiff(todayYmd(), s);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}
function countdownParts(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}
function shortCountdown(ms) {
  const c = countdownParts(ms);
  if (ms <= 0) return "now";
  if (c.d) return `${c.d}d ${c.h}h`;
  if (c.h) return `${c.h}h ${c.m}m`;
  return `${c.m}m ${pad2(c.s)}s`;
}

function buildClockFace() {
  const g = $("#ticks");
  if (!g || g.childElementCount) return;
  let html = "";
  for (let i = 0; i < 60; i++) {
    const major = i % 5 === 0;
    const a = (i * 6 * Math.PI) / 180, r1 = major ? 46 : 50, r2 = 53;
    html += `<line class="tick ${major ? "major" : ""}" x1="${60 + r1 * Math.sin(a)}" y1="${60 - r1 * Math.cos(a)}" x2="${60 + r2 * Math.sin(a)}" y2="${60 - r2 * Math.cos(a)}"/>`;
  }
  g.innerHTML = html;
}

let lastAutoRefresh = 0;
function tickClock() {
  const z = zoned();
  const h12 = ((z.h + 11) % 12) + 1, ampm = z.h >= 12 ? "PM" : "AM";
  const side = $("#clock");
  if (side) side.innerHTML = `<div class="side-time">${h12}:${pad2(z.mi)} <small>${ampm}</small></div><div>${fmtYmd(todayYmd(), { weekday: "long", day: "numeric", month: "short" })} · IST</div>`;
  if (state.tab !== "home") return;
  const dg = $("#digital");
  if (dg) dg.innerHTML = `<span class="hm">${h12}:${pad2(z.mi)}</span><span class="sec">:${pad2(z.s)}</span><span class="ampm">${ampm}</span>`;
  const rot = (el, deg) => el && el.setAttribute("transform", `rotate(${deg} 60 60)`);
  rot($("#hand-h"), (z.h % 12) * 30 + z.mi * 0.5);
  rot($("#hand-m"), z.mi * 6 + z.s * 0.1);
  rot($("#hand-s"), z.s * 6);
  renderNextUp();
}

function renderNextUp() {
  const box = $("#next-up");
  if (!box) return;
  const n = state.nextUp, p = state.nextPing;
  if (!n && !p) { box.hidden = true; return; }
  box.hidden = false;
  let html = "";
  if (n) {
    const left = new Date(n.due_at).getTime() - nowMs();
    const c = countdownParts(left);
    const unit = (v, l) => `<div class="cd-box"><b>${pad2(v)}</b><span>${l}</span></div>`;
    html += `<div class="nu-main k-${esc(n.kind)} ${FEAT.detail ? "tappable" : ""}">
      <div class="nu-label">Next up</div>
      <div class="nu-title"><span class="nu-ico">${n.icon}</span>${esc(n.title)}</div>
      <div class="nu-when">${esc(n.due_text)}</div></div>
      <div class="countdown" aria-label="Time left">${c.d ? unit(c.d, c.d === 1 ? "day" : "days") : ""}${unit(c.h, "hrs")}${unit(c.m, "min")}${unit(c.s, "sec")}</div>`;
    if (left <= 0 && Date.now() - lastAutoRefresh > 15000) { lastAutoRefresh = Date.now(); loadHome().catch(() => {}); }
  }
  if (p) {
    const left = new Date(p.at).getTime() - nowMs();
    html += `<div class="nu-ping">🔔 Next ping <b>${esc(p.title)}</b> · ${esc(p.when)} <span class="muted">(${shortCountdown(left)})</span></div>`;
  }
  box.innerHTML = html;
}

function renderWeekStrip(days) {
  const el = $("#week-strip");
  if (!el) return;
  const today = todayYmd();
  el.innerHTML = days.map((d) => `
    <button class="wday ${d.date === today ? "today" : ""} ${d.count ? "busy" : ""}" data-date="${d.date}"
      aria-label="${esc(fmtYmd(d.date, { weekday: "long", day: "numeric", month: "long" }))}: ${d.count || "nothing"} due">
      <span class="dow">${esc(d.dow)}</span><span class="d">${d.day}</span>
      <span class="dots">${d.kinds.slice(0, 3).map((k) => `<i class="k-${esc(k)}"></i>`).join("")}</span>
    </button>`).join("");
  $$(".wday", el).forEach((b) => b.addEventListener("click", () => {
    state.calSel = b.dataset.date; state.calMonth = b.dataset.date.slice(0, 7); go("calendar");
  }));
}

// ------------------------------------------------------------------ home
async function loadHome() {
  const d = await api("/api/overview");
  $("#greet").textContent = d.greeting;
  $("#today-date").textContent = d.date;
  state.nextUp = d.next_due;
  state.nextPing = d.next_reminders[0] || null;
  renderWeekStrip(d.week_strip || []);
  tickClock();
  setBadge("reminders", d.counts.overdue);
  const c = d.counts;
  const stat = (n, l, tab, alert = false) => `<button class="stat ${alert ? "alert" : ""}" data-go="${tab}"><div class="n">${n}</div><div class="l">${l}</div></button>`;
  const sections = [];
  if (d.overdue.length) sections.push(["Overdue", d.overdue]);
  sections.push(["Today", d.today]);
  if (d.week.length) sections.push(["Next 7 days", d.week]);
  if (d.later.length) sections.push(["Later", d.later]);
  const list = (items) => items.length ? `<div class="list">${items.map((i) => itemRow(i)).join("")}</div>`
    : `<div class="card empty small">Nothing here. Enjoy the free time ✨</div>`;
  const watch = d.watchers.length ? `
    <div class="section-head"><h2>Watching</h2><a href="#watchers" data-go="watchers" class="small">All</a></div>
    <div class="list">${d.watchers.map((w) => `
      <div class="row"><div class="ico">${w.status === "found" ? "🎯" : "👀"}</div>
        <div class="body"><div class="title">${esc(w.title)}</div>
        <div class="meta">${w.status === "found" ? `<span class="pill found">✓ Found</span> ${esc(w.answer || "")}` : `checked ${esc(w.last_check || "not yet")} · next ${esc(w.next_check || "soon")}`}</div></div></div>`).join("")}
    </div>` : "";
  const plans = d.plans?.length ? `
    <div class="section-head"><h2>Plans in progress</h2><a href="#plans" data-go="plans" class="small">All</a></div>
    <div class="plan-mini-list">${d.plans.map(planMini).join("")}</div>` : "";
  renderDayProgress(c);
  if (FEAT.commands) $("#home-composer").composer?.setChips(smartChips(d));
  $("#home-data").innerHTML = `
    <div class="stats">
      ${c.overdue ? stat(c.overdue, "Overdue", "reminders", true) : stat(c.today, "Due today", "reminders")}
      ${stat(c.week, "This week", "reminders")}
      ${noWatchers() ? stat(c.plans ?? 0, "Plans", "plans") : stat(c.watchers, c.found ? `Watching · ${c.found} found` : "Watching", "watchers")}
      ${stat(c.facts, "Facts saved", "memory")}
    </div>
    ${sections.map(([h, items]) => `<div><div class="section-head"><h2>${h}</h2></div>${list(items)}</div>`).join("")}
    ${plans}
    ${watch}`;
  $$("[data-open-plan]", $("#home-data")).forEach((el) => el.addEventListener("click", () => openPlan(+el.dataset.openPlan)));
  $$("[data-go]", $("#home-data")).forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); go(el.dataset.go); }));
  bindItemRows($("#home-data"), loadHome);
  LOCAL()?.afterHome?.($("#home-data"));
}


// ------------------------------------------------------------------ calendar
const calCache = new Map();  // "YYYY-MM" -> data for that month's 6-week grid

function calGridStart(month) {          // Monday on/before the 1st
  const first = `${month}-01`;
  return addDays(first, -weekdayMon0(first));
}

async function loadCalendar(force = false) {
  if (!state.calMonth) state.calMonth = todayYmd().slice(0, 7);
  if (!state.calSel) state.calSel = todayYmd();
  if (force) calCache.clear();
  const month = state.calMonth, start = calGridStart(month);
  let data = calCache.get(month);
  if (!data) {
    data = await api(`/api/calendar?start=${start}&end=${addDays(start, 42)}`);
    calCache.set(month, data);
  }
  if (month !== state.calMonth) return;  // user moved on while loading
  renderCalendar(data, start);
}

function groupBy(list, key) {
  const m = new Map();
  for (const x of list) { if (!m.has(x[key])) m.set(x[key], []); m.get(x[key]).push(x); }
  return m;
}

function renderCalendar(data, start) {
  const month = state.calMonth, today = todayYmd();
  const byDate = groupBy(data.events, "date");
  const [yy, mm] = month.split("-").map(Number);
  $("#cal-title").textContent = fmtYmd(`${month}-01`, { month: "long", year: "numeric" });
  const inMonth = data.events.filter((e) => e.date.startsWith(month));
  const overdue = inMonth.filter((e) => e.overdue).length;
  $("#cal-sub").textContent = inMonth.length
    ? `${inMonth.length} thing${inMonth.length === 1 ? "" : "s"} this month${overdue ? ` · ${overdue} overdue` : ""}`
    : "Nothing scheduled this month";

  let cells = "";
  for (let i = 0; i < 42; i++) {
    const date = addDays(start, i);
    const evs = byDate.get(date) || [];
    const [, m, d] = date.split("-").map(Number);
    const cls = ["cal-cell"];
    if (m !== mm) cls.push("out");
    if (date === today) cls.push("today");
    if (date === state.calSel) cls.push("sel");
    if (weekdayMon0(date) >= 5) cls.push("weekend");
    if (evs.some((e) => e.overdue)) cls.push("has-overdue");
    const kinds = [...new Set(evs.map((e) => e.kind))].slice(0, 4);
    const label = `${fmtYmd(date, { weekday: "long", day: "numeric", month: "long" })}${evs.length ? `, ${evs.length} item${evs.length > 1 ? "s" : ""}` : ""}`;
    cells += `<button class="${cls.join(" ")}" data-date="${date}" role="gridcell" aria-selected="${date === state.calSel}" aria-label="${esc(label)}" tabindex="-1">
      <span class="num">${d}</span>
      <span class="dots">${kinds.map((k) => `<i class="k-${esc(k)}"></i>`).join("")}</span>
      <span class="evs">${evs.slice(0, 3).map((e) => `<span class="ev k-${esc(e.kind)} ${e.status === "done" ? "done" : ""} ${e.overdue ? "late" : ""}">${e.time && !/^12:00 AM$/.test(e.time) ? `<b>${esc(e.time.replace(":00 ", " ").replace(" ", "").toLowerCase())}</b> ` : ""}${esc(e.title)}</span>`).join("")}${evs.length > 3 ? `<span class="more">+${evs.length - 3} more</span>` : ""}</span>
    </button>`;
  }
  const grid = $("#cal-grid");
  grid.innerHTML = cells;
  $$(".cal-cell", grid).forEach((c) => c.addEventListener("click", () => selectDay(c.dataset.date)));

  const used = [...new Set(data.events.map((e) => e.kind))];
  $("#cal-legend").innerHTML = used.length
    ? used.map((k) => `<span class="k-${esc(k)}"><i></i>${esc(KIND_LABEL[k] || k)}</span>`).join("")
    : "";
  renderDay(data);
}

function selectDay(date) {
  state.calSel = date;
  const month = date.slice(0, 7);
  if (month !== state.calMonth) { state.calMonth = month; loadCalendar().catch(fail); return; }
  $$("#cal-grid .cal-cell").forEach((c) => {
    const on = c.dataset.date === date;
    c.classList.toggle("sel", on);
    c.setAttribute("aria-selected", on);
  });
  renderDay(calCache.get(state.calMonth));
}

function renderDay(data) {
  if (!data) return;
  const date = state.calSel;
  const showPings = localStorage.getItem("nudge-pings") !== "off";
  const evs = data.events.filter((e) => e.date === date);
  const pings = showPings ? data.reminders.filter((r) => r.date === date) : [];
  $("#day-head").innerHTML = `
    <div class="day-big">${parseYmd(date).getUTCDate()}</div>
    <div><div class="day-name">${esc(fmtYmd(date, { weekday: "long" }))}</div>
      <div class="muted small">${esc(fmtYmd(date, { month: "long", year: "numeric" }))} · ${esc(relDay(date))}</div></div>`;
  const input = $("#cal-composer input");
  if (input) input.placeholder = `Add to ${fmtYmd(date, { weekday: "short", day: "numeric", month: "short" })}… e.g. dentist 5pm`;

  const rows = [
    ...evs.map((e) => ({ at: e.at, html: agendaEvent(e) })),
    ...pings.map((r) => ({ at: r.at, html: agendaPing(r) })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  $("#day-agenda").innerHTML = rows.length
    ? `<div class="agenda">${rows.map((r) => r.html).join("")}</div>`
    : `<div class="day-empty"><div class="big">🌤️</div>Nothing on this day.<br><span class="muted small">Type above to add something.</span></div>`;
  const reloadCal = () => loadCalendar(true).catch(fail);
  bindItemRows($("#day-agenda"), reloadCal);
  if (FEAT.detail) $$(".ping-row[data-item]", $("#day-agenda")).forEach((r) => {
    r.addEventListener("click", () => openItem(r.dataset.item, reloadCal));
    r.addEventListener("keydown", (e) => { if (e.key === "Enter") openItem(r.dataset.item, reloadCal); });
  });
}

function agendaEvent(e) {
  const tags = [`<span class="tag k-${esc(e.kind)}"><span class="dot"></span>${esc(KIND_LABEL[e.kind] || e.kind)}</span>`];
  if (e.recurring) tags.push(`<span class="tag">🔁 ${e.occurrence ? "Repeat" : "Repeats"}</span>`);
  if (e.priority) tags.push('<span class="tag nag">⚡ Nag</span>');
  if (e.overdue) tags.push('<span class="tag late">Overdue</span>');
  if (e.status === "done") tags.push('<span class="tag">✓ Done</span>');
  if (e.plan_id) tags.push(planTag(e));
  const actionable = e.status === "active" && !e.occurrence;
  return `<div class="agenda-row k-${esc(e.kind)}">
    <div class="agenda-time">${esc(e.time)}</div>
    <div class="row-wrap" data-id="${e.id}">
      <div class="row k-${esc(e.kind)} ${e.overdue ? "overdue" : ""} ${e.status === "done" ? "is-done" : ""}">
        <div class="ico">${e.icon}</div>
        <div class="body"><div class="title">${esc(e.title)}</div>
          <div class="meta"><span class="when">${esc(e.rel)}</span>${tags.join("")}</div>
          ${e.done_note ? noteLine(e.done_note) : ""}</div>
        ${actionable ? `<div class="row-actions">
          <button class="done-btn" data-act="done" title="Mark done" aria-label="Mark done">${icon("check")}</button>
          <button class="more-btn" data-act="more" title="More" aria-label="More actions">⋯</button></div>` : ""}
      </div>
    </div></div>`;
}

function agendaPing(r) {
  const what = r.type === "due" ? "Due now" : r.type === "nag" ? "Nag" : r.type === "snooze" ? "Snoozed" : (r.label ? `${r.label.replace(/^in /, "")} before` : "Reminder");
  return `<div class="agenda-row ping-row" data-item="${r.item_id}" ${FEAT.detail ? 'role="button" tabindex="0"' : ""}>
    <div class="agenda-time">${esc(r.time)}</div>
    <div class="ping k-${esc(r.kind)} ${r.status === "sent" ? "sent" : ""}">🔔 <span><b>${esc(what)}</b> · ${esc(r.title)}</span>${r.status === "sent" ? '<span class="muted small">sent</span>' : ""}</div>
  </div>`;
}

function shiftMonth(n) {
  const [y, m] = state.calMonth.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  state.calMonth = t.toISOString().slice(0, 7);
  // keep the same day-of-month where possible
  const day = Math.min(+state.calSel.slice(8, 10), new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate());
  state.calSel = `${state.calMonth}-${pad2(day)}`;
  loadCalendar().catch(fail);
}

function setupCalendar() {
  $("#cal-prev").innerHTML = icon("left");
  $("#cal-next").innerHTML = icon("right");
  $("#cal-prev").addEventListener("click", () => shiftMonth(-1));
  $("#cal-next").addEventListener("click", () => shiftMonth(1));
  $("#cal-today").addEventListener("click", () => { const t = todayYmd(); state.calMonth = t.slice(0, 7); selectDay(t); loadCalendar().catch(fail); });
  const pingBox = $("#show-pings");
  pingBox.checked = localStorage.getItem("nudge-pings") !== "off";
  pingBox.addEventListener("change", () => { localStorage.setItem("nudge-pings", pingBox.checked ? "on" : "off"); renderDay(calCache.get(state.calMonth)); });

  const grid = $("#cal-grid");
  grid.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step) { e.preventDefault(); selectDay(addDays(state.calSel, step)); }
    else if (e.key === "PageUp") { e.preventDefault(); shiftMonth(-1); }
    else if (e.key === "PageDown") { e.preventDefault(); shiftMonth(1); }
    else if (e.key === "Home") { e.preventDefault(); $("#cal-today").click(); }
  });
  // swipe between months on phones
  let x0 = null, y0 = null;
  grid.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  grid.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) shiftMonth(dx < 0 ? 1 : -1);
    x0 = null;
  }, { passive: true });

  // "Add to <day>": the selected date is added unless the text already says when
  const SAYS_WHEN = /\b(today|tonight|tomorrow|tmrw|kal|parso|next|every|daily|weekly|monthly|yearly|in \d+|on \d|\d{1,2}(st|nd|rd|th)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|\d{1,2}[/-]\d{1,2})\b/i;
  makeComposer($("#cal-composer"), {
    placeholder: "Add to this day…",
    prefix: (t) => (SAYS_WHEN.test(t) || /^(tell|notify|remember|note|secret)\b/i.test(t) ? t : `${t} on ${fmtYmd(state.calSel, { day: "numeric", month: "short", year: "numeric" })}`),
    onSaved: () => { loadCalendar(true).catch(fail); },
  });
}

// ------------------------------------------------------------------ reminders
async function loadReminders() {
  const d = await api(`/api/items?status=${state.remStatus}`);
  const all = d.items;
  // header
  if (state.remStatus === "active") {
    const today = todayYmd();
    const overdue = all.filter((i) => i.overdue).length;
    const dueToday = all.filter((i) => !i.overdue && i.due_at && istYmdOf(i.due_at) === today).length;
    const week = all.filter((i) => i.due_at && dayDiff(today, istYmdOf(i.due_at)) < 7 && !i.overdue).length;
    const next = all.find((i) => !i.overdue);
    pageHead("#rem-head", {
      icon: "🔔",
      title: next ? `Next: <b>${esc(next.title)}</b> ${esc(next.due_rel)}` : "Nothing coming up",
      sub: `${all.length} active reminder${all.length === 1 ? "" : "s"} · ${all.filter((i) => i.recurrence).length} repeating`,
      stats: [{ n: overdue, l: "Overdue", tone: overdue ? "bad" : "" }, { n: dueToday, l: "Today" }, { n: week, l: "Next 7 days" }],
    });
  } else {
    pageHead("#rem-head", { icon: "✅", title: `${all.length} completed recently`, sub: "Your last 50 finished reminders" });
  }
  // kind chips with counts
  const counts = {};
  all.forEach((i) => { counts[i.kind] = (counts[i.kind] || 0) + 1; });
  const kinds = Object.keys(counts);
  if (state.remKind !== "all" && !kinds.includes(state.remKind)) state.remKind = "all";
  $("#rem-kinds").innerHTML = [["all", all.length], ...kinds.map((k) => [k, counts[k]])].map(([k, n]) =>
    `<button class="chip ${k === "all" ? "" : `k-${esc(k)} kind-chip`} ${state.remKind === k ? "on" : ""}" data-k="${k}">${k === "all" ? "All" : `<i></i>${esc(KIND_LABEL[k] || k)}`}<span class="cnt">${n}</span></button>`).join("");
  $$("#rem-kinds .chip").forEach((b) => b.addEventListener("click", () => { state.remKind = b.dataset.k; loadReminders(); }));

  const items = all.filter((i) => state.remKind === "all" || i.kind === state.remKind);
  if (!items.length) {
    $("#rem-data").innerHTML = empty(state.remStatus === "done" ? "📭" : "🗓️", state.remStatus === "done" ? "Nothing completed yet." : "No reminders. Type one above, e.g. <i>pay rent on 5th 10am</i>.");
    return;
  }
  // group: Overdue, then one group per day with a calendar badge
  const groups = [];
  for (const it of items) {
    const key = state.remStatus === "done" ? "done" : it.overdue ? "overdue" : istYmdOf(it.due_at);
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push((g = { key, items: [] }));
    g.items.push(it);
  }
  $("#rem-data").innerHTML = `<div class="day-groups">${groups.map((g) => {
    let badge, label;
    if (g.key === "overdue") { badge = `<div class="day-badge late"><b>!</b><span>Late</span></div>`; label = "Overdue"; }
    else if (g.key === "done") { badge = `<div class="day-badge done"><b>✓</b><span>Done</span></div>`; label = "Completed"; }
    else {
      badge = `<div class="day-badge ${g.key === todayYmd() ? "today" : ""}"><span>${esc(fmtYmd(g.key, { weekday: "short" }))}</span><b>${parseYmd(g.key).getUTCDate()}</b><span>${esc(fmtYmd(g.key, { month: "short" }))}</span></div>`;
      const r = relDay(g.key);
      label = `${r[0].toUpperCase()}${r.slice(1)} · ${fmtYmd(g.key, { weekday: "long" })}`;
    }
    return `<div class="day-group">${badge}<div class="day-items">
      <div class="day-label"><b>${esc(label)}</b><span>${g.items.length} item${g.items.length > 1 ? "s" : ""}</span></div>
      <div class="list">${g.items.map((i) => itemRow(i, { showDay: g.key === "overdue" || g.key === "done" })).join("")}</div></div></div>`;
  }).join("")}</div>`;
  bindItemRows($("#rem-data"), loadReminders);
}

// ------------------------------------------------------------------ watchers
async function loadWatchers() {
  const d = await api("/api/watchers");
  const ws = d.watchers;
  const failingN = ws.filter((w) => Object.keys(w.failing).length).length;
  const activeN = ws.filter((w) => w.status === "active").length, foundN = ws.filter((w) => w.status === "found").length;
  setBadge("watchers", failingN);
  pageHead("#watch-head", {
    icon: "👀",
    title: activeN ? `Watching <b>${activeN}</b> thing${activeN === 1 ? "" : "s"} for you` : "Nothing being watched",
    sub: "Pages are checked every few hours. AI only looks when something relevant changes.",
    stats: [{ n: activeN, l: "Watching" }, { n: foundN, l: "Found", tone: foundN ? "good" : "" }, { n: failingN, l: "Trouble", tone: failingN ? "bad" : "" }],
  });
  if (!ws.length) {
    $("#watch-data").innerHTML = empty("👀", "Nothing watched yet. Try <i>tell me when the JEE Main session 2 exam date is announced</i>.");
    return;
  }
  const host = (u) => { try { const x = new URL(u); return x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/$/, ""); } catch { return u; } };
  const letter = (u) => { try { return new URL(u).hostname.replace(/^www\./, "")[0].toUpperCase(); } catch { return "?"; } };
  const order = { active: 0, found: 1 };
  ws.sort((a, b) => (order[a.status] ?? 2) - (order[b.status] ?? 2));
  $("#watch-data").innerHTML = `<div class="watch-grid">${ws.map((w) => {
    const failing = Object.entries(w.failing);
    const st = w.status === "found" ? "found" : w.pending ? "asking" : failing.length ? "failing" : "watching";
    const pill = { found: '<span class="pill found">✓ Found</span>', asking: '<span class="pill ready">🤔 Is this it?</span>', failing: '<span class="pill failing">⚠ Trouble</span>', watching: '<span class="pill watching"><span class="pulse"></span>Watching</span>' }[st];
    let cadence = "";
    if (w.status === "active") {
      const a = w.last_check_at ? new Date(w.last_check_at).getTime() : null, b = w.next_check_at ? new Date(w.next_check_at).getTime() : null;
      const pct = a && b && b > a ? Math.min(100, Math.max(2, ((nowMs() - a) / (b - a)) * 100)) : 0;
      cadence = `<div class="cadence">
        <div class="cad-row"><span>Checked ${esc(w.last_check || "not yet")}</span><span>next ${esc(w.next_check || "soon")}</span></div>
        <div class="cad-bar" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="Time until next check"><div style="width:${pct}%"></div></div>
        <div class="cad-note">Every ${esc(w.interval_hours)}h · speeds up when the page changes</div></div>`;
    }
    let answer = "";
    if (w.status === "found") {
      const dt = w.answer_date_raw;
      const tile = dt ? `<div class="date-tile"><span>${esc(fmtYmd(dt, { month: "short" }))}</span><b>${parseYmd(dt).getUTCDate()}</b><span>${parseYmd(dt).getUTCFullYear()}</span></div>` : '<div class="date-tile"><b>🎯</b></div>';
      answer = `<div class="answer-box">${tile}<div class="ans-body"><b>${esc(w.answer || "Answer found")}</b>
        ${dt ? `<div class="muted small">${esc(w.answer_date)} · ${esc(relDay(dt))}</div>` : ""}
        ${w.evidence ? `<blockquote>“${esc(w.evidence)}”</blockquote>` : ""}</div></div>`;
    }
    if (w.pending) {
      const p = w.pending;
      answer += `<div class="answer-box asking"><div class="date-tile"><b>🤔</b></div><div class="ans-body"><b>${esc(p.answer || "Possible answer")}</b>
        ${p.date ? `<div class="muted small">📅 ${esc(p.date)}${p.end_date ? ` → ${esc(p.end_date)}` : ""}</div>` : ""}
        ${p.evidence ? `<blockquote>“${esc(p.evidence)}”</blockquote>` : ""}
        ${p.url ? `<a class="small" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(host(p.url))}</a>` : ""}
        ${p.note ? `<div class="muted small">${esc(p.note)}</div>` : ""}
        <div class="watch-actions"><button class="btn sm primary" data-a="confirm" data-yes="1">✅ Yes, track it</button>
          <button class="btn sm" data-a="confirm" data-yes="">❌ No, keep watching</button></div></div></div>`;
    } else if (w.hint && w.status === "active") {
      answer += `<div class="muted small hint-line">👀 Last new line that matched: “${esc(w.hint)}”</div>`;
    }
    return `<div class="card watch-card s-${st}" data-id="${w.id}">
      <div class="wc-top">
        <div class="wc-ico">${{ found: "🎯", asking: "🤔", failing: "⚠️", watching: "👀" }[st]}</div>
        <div class="wc-titles"><div class="watch-title">${esc(w.title)}</div>
          ${w.question !== w.title ? `<div class="watch-q">${esc(w.question)}</div>` : ""}</div>
        ${pill}
      </div>
      ${answer}
      <div class="sources">${w.urls.map((u) => `<a class="src" href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(u)}"><span class="fav">${esc(letter(u))}</span><span class="src-host">${esc(host(u))}</span></a>`).join("")}</div>
      ${failing.map(([u, n]) => `<div class="warn-box">⚠ ${esc(host(u))}: couldn't load it ${n} time${n > 1 ? "s" : ""} in a row</div>`).join("")}
      ${cadence}
      <div class="watch-actions">
        ${w.status === "active" ? `<button class="btn sm" data-a="check">${icon("refresh")} Check now</button><button class="btn sm ghost danger" data-a="stop">Stop</button>`
          : '<button class="btn sm" data-a="reopen">👀 Wrong, keep watching</button><button class="btn sm ghost danger" data-a="stop">Remove</button>'}
        <span class="wc-id">#${w.id}</span>
      </div></div>`;
  }).join("")}</div>`;
  $$(".watch-card").forEach((card) => {
    const id = card.dataset.id;
    $$("[data-a]", card).forEach((b) => b.addEventListener("click", () => busy(b, async () => {
      const a = b.dataset.a;
      if (a === "stop") {
        const ok = FEAT.edit ? await ask("Stop this watcher?", '<p class="sheet-sub">Reminders it already set stay.</p>', [{ v: "yes", label: "🛑 Stop watching", cls: "danger" }])
          : confirm("Stop this watcher?");
        if (!ok) return;
      }
      if (a === "check") { b.classList.add("spin"); b.lastChild.textContent = " Checking…"; }
      try {
        const r = await api(`/api/watchers/${id}/${a}`, a === "confirm" ? { yes: Boolean(b.dataset.yes) } : {});
        toast(esc(r.message) + (r.errors && r.errors.length ? `<br>⚠️ ${esc(r.errors[0])}` : ""));
      } catch (err) { fail(err); }
      loadWatchers();
    })));
  });
}

// ------------------------------------------------------------------ memory
async function loadMemory() {
  const d = await api("/api/facts");
  state.facts = d.facts;
  renderFacts();
}
function renderFacts() {
  const q = $("#fact-filter").value.trim().toLowerCase();
  const kind = state.factKind || "all";
  const all = state.facts;
  pageHead("#mem-head", {
    icon: "🧠",
    title: all.length ? `<b>${all.length}</b> thing${all.length === 1 ? "" : "s"} remembered` : "Nothing remembered yet",
    sub: "Dated facts (passport, warranty, renewals) get reminders automatically.",
    stats: [{ n: all.filter((f) => f.date).length, l: "With date" }, { n: all.filter((f) => f.sensitive).length, l: "Private" }],
  });
  const facts = all.filter((f) => (!q || f.text.toLowerCase().includes(q))
    && (kind === "all" || (kind === "dated" && f.date) || (kind === "private" && f.sensitive)));
  if (!all.length) { $("#mem-data").innerHTML = empty("🧠", "No facts yet. Try <i>remember my passport expires on 12 March 2029</i>."); return; }
  if (!facts.length) { $("#mem-data").innerHTML = `<div class="card empty small">No facts match.</div>`; return; }
  $("#mem-data").innerHTML = `<div class="fact-grid">${facts.map((f) => `
    <div class="fact-card ${f.sensitive ? "private" : ""} ${f.date ? "dated" : ""}" data-id="${f.id}">
      <div class="fc-top"><span class="fc-ico">${f.sensitive ? "🔒" : f.date ? "📅" : "🧠"}</span>
        <span class="fc-saved">Saved ${esc(f.saved)}</span>
        <button class="fc-del" data-a="forget" title="Forget" aria-label="Forget this fact">✕</button></div>
      <div class="fc-text" ${f.sensitive ? 'tabindex="0" title="Tap to show"' : ""}>${esc(f.text)}</div>
      ${f.date || f.sensitive || f.item_id ? `<div class="fc-foot">
        ${f.date ? `<span class="tag">📅 ${esc(f.date)}</span>` : ""}
        ${f.item_id ? '<span class="tag">🔔 reminders on</span>' : ""}
        ${f.sensitive ? '<span class="tag">🔒 stays on this machine</span>' : ""}</div>` : ""}
    </div>`).join("")}</div>`;
  if (FEAT.fact_edit) {
    $$(".fact-card").forEach((card) => {
      const f = state.facts.find((x) => String(x.id) === card.dataset.id);
      card.classList.add("tappable");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.addEventListener("click", (e) => { if (!e.target.closest("button")) openFact(f); });
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === card) openFact(f); });
    });
  }
  $$(FEAT.fact_edit ? ".nothing-here" : ".fact-card.private .fc-text").forEach((t) => {
    const toggle = () => t.classList.toggle("shown");
    t.addEventListener("click", toggle);
    t.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
  });
  $$(".fact-card [data-a=forget]").forEach((b) => b.addEventListener("click", async (e) => {
    e.stopPropagation();
    const id = b.closest(".fact-card").dataset.id;
    if (FEAT.fact_edit) { forgetFact(state.facts.find((x) => String(x.id) === id)); return; }
    if (!confirm("Forget this fact? Its reminders are removed too.")) return;
    try { toast((await api(`/api/facts/${id}/forget`, {})).message); loadMemory(); } catch (err) { fail(err); }
  }));
}

// ------------------------------------------------------------------ status
function barChart(days) {
  // One series (cloud AI calls/day): one colour, no legend, rounded data-ends, 2px gaps, label only on the peak.
  const W = 320, H = 150, padB = 22, padT = 18;
  const max = Math.max(1, ...days.map((d) => d.cloud));
  const slot = W / days.length, bw = Math.min(28, slot - 2);
  const peak = days.reduce((a, d, i) => (d.cloud > days[a].cloud ? i : a), 0);
  const h = (v) => (v / max) * (H - padB - padT);
  const bars = days.map((d, i) => {
    const x = i * slot + (slot - bw) / 2, bh = Math.max(d.cloud ? 3 : 0, h(d.cloud)), y = H - padB - bh, r = Math.min(4, bh / 2);
    const path = bh ? `M${x},${H - padB} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${H - padB} Z` : "";
    return `<g data-i="${i}">
      <rect class="bar-hit" x="${i * slot}" y="0" width="${slot}" height="${H - padB}"></rect>
      ${path ? `<path class="bar" d="${path}"></path>` : ""}
      ${i === peak && d.cloud ? `<text class="value-label" x="${x + bw / 2}" y="${y - 5}" text-anchor="middle">${d.cloud}</text>` : ""}
      <text class="axis-label" x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(d.label)}</text></g>`;
  }).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cloud AI calls per day for the last 7 days">
    <line class="baseline" x1="0" x2="${W}" y1="${H - padB}" y2="${H - padB}"></line>${bars}</svg>`;
}

function bindChartTooltips(container, days) {
  const tip = $("#tooltip");
  $$(".chart g[data-i]", container).forEach((g) => {
    const d = days[+g.dataset.i];
    const show = () => {
      const r = g.getBoundingClientRect();
      tip.innerHTML = `<b>${esc(d.label === "Today" ? "Today" : d.label)} ${esc(d.date)}</b><br>${d.cloud} cloud · ${d.local} local${d.failed ? ` · ${d.failed} failed` : ""}`;
      tip.style.left = `${r.left + r.width / 2}px`;
      tip.style.top = `${r.top + 8}px`;
      tip.hidden = false;
      $(".bar", g)?.classList.add("hover");
    };
    const hide = () => { tip.hidden = true; $(".bar", g)?.classList.remove("hover"); };
    g.addEventListener("mouseenter", show);
    g.addEventListener("mouseleave", hide);
    g.addEventListener("click", () => { show(); setTimeout(hide, 2200); });
  });
}

async function loadStatus() {
  const d = await api("/api/status");
  const pct = Math.min(100, Math.round((d.cloud_today / Math.max(1, d.cap)) * 100));
  const level = pct >= 100 ? "critical" : pct >= 60 ? "warning" : "good";
  const label = { good: "✓ Healthy", warning: "⚠ Getting close to the soft cap",
    critical: d.local ? "⛔ Daily limit reached: fast parser only" : "⛔ Cap reached: using the local model" }[level];
  const ready = d.chain.filter((p) => p.ready).length;
  pageHead("#status-head", {
    icon: level === "good" ? "💚" : level === "warning" ? "🟡" : "🔴",
    title: level === "good" ? "All systems normal" : level === "warning" ? "Cloud AI quota getting low"
      : d.local ? "AI daily limit reached: everything still works without it" : "Cloud AI cap reached: running on the local model",
    sub: `${d.local ? "Opened" : "Running since"} ${esc(d.uptime_since || "—")} · quiet hours ${esc(d.quiet_hours)}`,
    stats: [{ n: d.counts?.items ?? "–", l: "Reminders" }, { n: d.pending_reminders, l: "Pings queued" },
            d.local ? { n: d.counts?.facts ?? "–", l: "Notes" } : { n: d.counts?.watchers ?? "–", l: "Watchers" },
            { n: `${ready}/${d.chain.length}`, l: "AI ready" }],
  });
  const providers = d.providers_today.length ? `<table><thead><tr><th>Provider</th><th class="num">OK</th><th class="num">Failed</th><th class="num">Tokens</th></tr></thead>
    <tbody>${d.providers_today.map((p) => `<tr><td>${esc(p.provider)}</td><td class="num">${p.ok}</td><td class="num">${p.fail}</td><td class="num">${(p.tokens || 0).toLocaleString()}</td></tr>`).join("")}</tbody></table>`
    : '<div class="muted small">No AI calls yet today. Most messages are understood without AI.</div>';
  const JOB_ICON = { "Daily digest": "📰", "Weekly review": "🗓️", "Watcher check": "👀", "Weekly web search": "🌐", "Nightly backup": "💾", Heartbeat: "❤️" };
  $("#status-data").innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-title"><h2>Cloud AI today</h2><span class="status-label ${level}">${label}</span></div>
        <div class="quota-n">${d.cloud_today} <small>/ ${d.cap} soft cap</small></div>
        <div class="meter ${level}" role="meter" aria-valuemin="0" aria-valuemax="${d.cap}" aria-valuenow="${d.cloud_today}"><div style="width:${pct}%"></div></div>
        ${providers}
      </div>
      <div class="card">
        <div class="card-title"><h2>Cloud AI calls · last 7 days</h2></div>
        ${barChart(d.days)}
        <details class="table-view"><summary>Show as table</summary>
          <table><thead><tr><th>Day</th><th class="num">Cloud</th><th class="num">Local</th><th class="num">Failed</th></tr></thead>
          <tbody>${d.days.map((x) => `<tr><td>${esc(x.label)} ${esc(x.date)}</td><td class="num">${x.cloud}</td><td class="num">${x.local}</td><td class="num">${x.failed}</td></tr>`).join("")}</tbody></table></details>
      </div>
      <div class="card">
        <div class="card-title"><h2>AI fallback chain</h2><span class="muted small">tried top to bottom</span></div>
        <div class="stepper">${d.chain.map((p, i) => `
          <div class="step ${p.ready ? "ready" : "off"}"><span class="step-n">${i + 1}</span>
            <div class="grow"><div class="step-name"><b>${esc(p.name)}</b> ${p.cloud ? '<span class="tag">cloud</span>' : '<span class="tag">local · private</span>'}</div>
              <div class="model">${esc(p.model)}</div>
              ${p.daily_limit ? `<div class="mini-meter"><div style="width:${Math.min(100, (p.used_today / p.daily_limit) * 100)}%"></div></div>` : ""}</div>
            <span class="step-state">${p.ready ? `<span class="ok-ico">✓</span> ${p.used_today}${p.daily_limit ? ` / ${p.daily_limit}` : " today"}` : '<span class="bad-ico">✕</span> no key'}</span></div>`).join("")}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h2>Schedule</h2><span class="muted small">runs with no AI</span></div>
        ${d.jobs.length ? `<div class="job-list">${d.jobs.map((j) => `<div class="job"><span class="job-ico">${JOB_ICON[j.name] || "⏱"}</span><span class="grow">${esc(j.name)}<span class="muted small"> · ${esc(j.next)}</span></span><span class="rel-chip">${esc(j.rel)}</span></div>`).join("")}</div>` : '<div class="muted small">Scheduler not running.</div>'}
      </div>
      <div class="card">
        <div class="card-title"><h2>Recent AI calls</h2></div>
        ${d.recent.length ? `<div class="call-list">${d.recent.map((r) => `<div class="call ${r.ok ? "" : "bad"}" ${r.error ? `title="${esc(r.error)}"` : ""}>
          <span class="call-dot"></span><b>${esc(r.provider)}</b><span class="tag">${esc(r.purpose || "")}</span>
          <span class="grow"></span><span class="muted small">${r.ms ? `${(r.ms / 1000).toFixed(1)}s · ` : ""}${esc(r.when)}</span></div>`).join("")}</div>` : '<div class="muted small">None yet.</div>'}
      </div>
      <div class="card">
        <div class="card-title"><h2>System</h2></div>
        <dl class="kv">
          <dt>${d.local ? "Opened" : "Running since"}</dt><dd>${esc(d.uptime_since || "—")}</dd>
          <dt>Pending reminder pings</dt><dd>${d.pending_reminders}</dd>
          <dt>Quiet hours</dt><dd>${esc(d.quiet_hours)}</dd>
          <dt>Last backup</dt><dd>${esc(d.last_backup || (d.local ? "not yet (Save backup file above)" : "not yet (runs 03:00)"))}</dd>
        </dl>
        ${d.local ? "" : '<div style="margin-top:14px"><a class="btn sm" href="/logout">Sign out on this device</a></div>'}
      </div>
    </div>`;
  bindChartTooltips($("#status-data"), d.days);
  await LOCAL()?.afterStatus?.($("#status-data"), d);
}

// ------------------------------------------------------------------ boot
// ------------------------------------------------------------------ sheets (small dialogs)
function openSheet(title, bodyHtml, onMount, { focus = true } = {}) {
  const dlg = $("#sheet");
  dlg.innerHTML = `<div class="sheet-inner">
    <div class="sheet-head"><h2 id="sheet-title">${title}</h2>
      <button class="icon-btn" type="button" data-close aria-label="Close">${icon("close")}</button></div>
    <div class="sheet-body">${bodyHtml}</div></div>`;
  const close = () => { if (dlg.open) dlg.close(); };
  $$("[data-close]", dlg).forEach((b) => b.addEventListener("click", close));
  dlg.onclick = (e) => { if (e.target === dlg) close(); };   // tap outside
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  onMount?.(dlg, close);
  if (focus) $(".sheet-body textarea, .sheet-body input:not([type=radio]):not([type=checkbox]):not([hidden]), .sheet-body select", dlg)?.focus();
}

function noteSheet(id, title, current, reload, alreadyDone = false) {
  openSheet(alreadyDone ? "📝 Note" : "✓ Done, with a note", `
    <p class="muted small sheet-sub">${esc(title)}</p>
    <textarea id="note-text" class="field" rows="4" maxlength="1000" placeholder="What happened? e.g. paid via UPI, ref 4471 · got roll no. 778812 · interview moved to Monday">${esc(current)}</textarea>
    <div class="sheet-actions">
      <button class="btn" type="button" data-close>Cancel</button>
      <button class="btn primary" type="button" id="note-save">${alreadyDone ? "Save note" : `${icon("check")} Mark done`}</button>
    </div>`, (dlg, close) => {
    $("#note-save", dlg).addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const note = $("#note-text", dlg).value.trim();
      try {
        const r = alreadyDone ? await api(`/api/items/${id}/note`, { note }) : await markDone(id, { note });
        if (!r) return;
        close(); toast(r.message); reload();
      } catch (err) { fail(err); }
    }));
  });
}

async function addToPlanSheet(id, title, reload) {
  let plans;
  try { ({ plans } = await api("/api/plans")); } catch (e) { fail(e); return; }
  openSheet("🧭 Add to a plan", `
    <p class="muted small sheet-sub">${esc(title)}</p>
    ${plans.length ? `<div class="pick-list">${plans.map((p, i) => `
      <label class="pick"><input type="radio" name="plan" value="${p.id}" ${i === 0 ? "checked" : ""}>
        <span><b>${esc(p.title)}</b><span class="muted small">${p.done}/${p.total} done</span></span></label>`).join("")}
      <label class="pick"><input type="radio" name="plan" value="new"><span><b>➕ New plan…</b></span></label>
    </div>` : ""}
    <input id="new-plan-name" class="field" maxlength="120" placeholder="Name of the new plan, e.g. Passport renewal" ${plans.length ? "hidden" : ""}>
    <label class="field-label" id="after-wrap" ${plans.length ? "" : "hidden"}>Comes after
      <select id="after-step" class="field"><option value="">Nothing (a starting step)</option></select></label>
    <div class="sheet-actions">
      <button class="btn" type="button" data-close>Cancel</button>
      <button class="btn primary" type="button" id="plan-add">Add</button>
    </div>`, (dlg, close) => {
    const chosen = () => $("input[name=plan]:checked", dlg)?.value || "new";
    const refresh = async () => {
      const v = chosen();
      $("#new-plan-name", dlg).hidden = v !== "new";
      $("#after-wrap", dlg).hidden = v === "new";
      if (v === "new") { $("#new-plan-name", dlg).focus(); return; }
      const plan = await api(`/api/plans/${v}`);
      const others = plan.nodes.filter((n) => n.id !== +id);
      $("#after-step", dlg).innerHTML = `<option value="">Nothing (a starting step)</option>${others.map((n) =>
        `<option value="${n.id}">${esc(n.title)}${n.due_at ? ` · ${esc(n.day)}` : ""}</option>`).join("")}`;
      const leaf = others.filter((n) => !plan.links.some(([a]) => a === n.id)).pop();   // end of the flow is the likely parent
      if (leaf) $("#after-step", dlg).value = String(leaf.id);
    };
    $$("input[name=plan]", dlg).forEach((r) => r.addEventListener("change", () => refresh().catch(fail)));
    if (plans.length) refresh().catch(fail);
    $("#plan-add", dlg).addEventListener("click", (e) => busy(e.currentTarget, async () => {
      try {
        let planId = chosen();
        if (planId === "new") {
          const name = $("#new-plan-name", dlg).value.trim();
          if (!name) { $("#new-plan-name", dlg).focus(); return; }
          planId = (await api("/api/plans", { title: name, item_id: +id })).id;
        } else {
          const after = $("#after-step", dlg).value;
          await api(`/api/plans/${planId}/attach`, { item_id: +id, after: after ? [+after] : [] });
        }
        close();
        toast("🧭 Added to the plan.", { label: "Open plan", run: () => openPlan(+planId, +id) });
        reload();
      } catch (err) { fail(err); }
    }));
  });
}

// ------------------------------------------------------------------ plans
function bindPlanTags(container) {
  $$("[data-plan]", container).forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation(); openPlan(+a.dataset.plan);
  }));
}

function openPlan(planId, select = null) {
  state.planId = planId; state.planSel = select; state.connectFrom = null; state.planForm = null;
  if (state.tab === "plans") load("plans"); else go("plans");
}

const pct = (p) => (p.total ? Math.round((100 * p.done) / p.total) : 0);
function progressRing(p, size = 44) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r, v = pct(p);
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${v}% done">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg ${v === 100 ? "full" : ""}" stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="50%" dy=".35em" text-anchor="middle">${v}%</text></svg>`;
}

function planMini(p) {
  const n = p.next;
  return `<button class="plan-mini" data-open-plan="${p.id}">
    ${progressRing(p, 40)}
    <span class="pm-body"><b>${esc(p.title)}</b>
      <span class="muted small">${n ? `➡️ ${esc(n.title)}${n.due_at ? ` · ${esc(n.due_rel)}` : ""}` : p.total ? "🎉 All done" : "No steps yet"}</span></span>
    <span class="pm-count">${p.done}/${p.total}</span></button>`;
}

async function loadPlans() {
  if (state.planId) return loadPlan(state.planId);
  const { plans } = await api("/api/plans");
  const ready = plans.reduce((a, p) => a + p.ready, 0);
  const steps = plans.reduce((a, p) => a + p.total, 0);
  const box = $("#plans-data");
  box.innerHTML = `
    <div class="page-head" id="plans-head"></div>
    <form class="card new-plan" id="new-plan" autocomplete="off">
      <div class="np-title"><span class="ask-badge">🧭</span><div><b>Start a plan</b>
        <div class="muted small">Connect reminders into steps. Branch when things happen side by side, then join them back.</div></div></div>
      <input class="field" name="title" placeholder="Plan name, e.g. ICG Assistant Commandant 2028" required maxlength="120">
      <textarea class="field" name="steps" rows="3" placeholder="First steps, one per line (optional). Dates are understood:&#10;Apply online by 27 Dec 11:59pm&#10;Download admit card&#10;CGCAT exam 10 Feb"></textarea>
      <div class="np-foot"><span class="muted small">Steps are chained in order. Add branches on the next screen, or type the whole plan in the Home box: <i>plan Goa trip: book tickets fri, then pack bag and buy snacks, then leave sat 6am</i></span>
        <button class="btn primary" type="submit">${icon("plus")} Create plan</button></div>
    </form>
    ${plans.length ? `<div class="plan-grid">${plans.map((p) => `
      <button class="card plan-card" data-open-plan="${p.id}">
        <div class="pc-top">${progressRing(p, 52)}
          <div class="pc-title"><b>${esc(p.title)}</b><span class="muted small">${p.done} of ${p.total} steps done${p.ends ? ` · last date ${esc(p.ends)}` : ""}</span></div></div>
        <div class="pc-bar"><i style="width:${pct(p)}%"></i></div>
        <div class="pc-next">${p.next ? `<span class="pill ready">Ready</span> <b>${esc(p.next.title)}</b>
          <span class="muted small">${p.next.due_at ? esc(p.next.due_text) : "no date"}</span>${p.ready > 1 ? ` <span class="muted small">+${p.ready - 1} more</span>` : ""}`
          : p.total ? '<span class="pill found">🎉 Complete</span>' : '<span class="muted small">No steps yet. Open it to add some.</span>'}</div>
      </button>`).join("")}</div>`
      : empty("🌱", "No plans yet. A plan links reminders together, like <i>apply → admit card → exam → interview</i>.")}`;
  pageHead("#plans-head", {
    icon: "🧭", title: plans.length ? `${plans.length} plan${plans.length > 1 ? "s" : ""}` : "Plans",
    sub: "Steps unlock when the steps before them are done. Finishing a step tells you what's next.",
    stats: [{ n: ready, l: "Ready now", tone: ready ? "good" : "" }, { n: steps, l: "Steps" }],
  });
  $$("[data-open-plan]", box).forEach((b) => b.addEventListener("click", () => openPlan(+b.dataset.openPlan)));
  $("#new-plan").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    busy($("button[type=submit]", f), async () => {
      try { openPlan((await api("/api/plans", { title: f.title.value, steps: f.steps.value })).id); } catch (err) { fail(err); }
    });
  });
}

async function loadPlan(id) {
  let plan;
  try { plan = await api(`/api/plans/${id}`); } catch (e) {
    if (e instanceof AuthError) throw e;
    state.planId = null; toast("That plan no longer exists."); return loadPlans();
  }
  state.plan = plan;
  if (state.planSel && !plan.nodes.some((n) => n.id === state.planSel)) state.planSel = null;
  const box = $("#plans-data");
  const late = plan.nodes.filter((n) => n.status === "active" && n.overdue).length;
  box.innerHTML = `
    <div class="plan-top">
      <button class="btn ghost sm" id="plan-back">${icon("left")} All plans</button>
      <div class="plan-tools">
        <button class="btn sm" id="plan-attach">＋ Existing reminder</button>
        <button class="btn sm" id="plan-rename">Rename</button>
        <button class="btn sm danger" id="plan-delete">Delete</button>
      </div>
    </div>
    <div class="card plan-hero">
      ${progressRing(plan, 58)}
      <div class="ph-text"><h2>${esc(plan.title)}</h2>
        <div class="muted small">${plan.done} of ${plan.total} done · ${plan.ready} ready now${late ? ` · <b class="bad">${late} overdue</b>` : ""}${plan.ends ? ` · last date ${esc(plan.ends)}` : ""}</div>
        <div class="pc-bar"><i style="width:${pct(plan)}%"></i></div></div>
    </div>
    <div class="plan-layout">
      <div class="card graph-card">
        <div class="graph-bar">
          <form id="quick-step" class="quick-step" autocomplete="off">
            <input class="field" name="text" maxlength="200" aria-label="New step">
            <button class="btn primary sm" type="submit">${icon("plus")} Add</button>
          </form>
          <div class="legend"><span><i class="lg done"></i>Done</span><span><i class="lg ready"></i>Ready</span><span><i class="lg wait"></i>Waiting</span><span><i class="lg late"></i>Overdue</span></div>
        </div>
        <div class="connect-banner" id="connect-banner" hidden></div>
        <div class="graph-scroll" id="graph-scroll"><div class="graph" id="graph"></div></div>
      </div>
      <div class="card step-panel" id="step-panel"></div>
    </div>`;
  $("#plan-back").addEventListener("click", () => { Object.assign(state, { planId: null, plan: null, planSel: null, connectFrom: null, planForm: null }); loadPlans().catch(fail); });
  $("#plan-rename").addEventListener("click", async () => {
    const t = prompt("Rename plan", plan.title);
    if (!t || t === plan.title) return;
    try { toast((await api(`/api/plans/${id}/rename`, { title: t })).message); loadPlan(id); } catch (e) { fail(e); }
  });
  $("#plan-delete").addEventListener("click", async () => {
    const ok = FEAT.edit
      ? await ask(`Delete the plan “${esc(plan.title)}”?`, '<p class="sheet-sub">Steps with a date stay as normal reminders. Steps without a date are removed.</p>', [{ v: "yes", label: "🗑️ Delete plan", cls: "danger" }])
      : confirm(`Delete the plan "${plan.title}"? Steps with a date stay as normal reminders; steps without one are removed.`);
    if (!ok) return;
    try { toast((await api(`/api/plans/${id}/delete`, {})).message); state.planId = null; loadPlans(); } catch (e) { fail(e); }
  });
  $("#plan-attach").addEventListener("click", () => attachSheet(plan).catch(fail));
  $("#quick-step").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.currentTarget, text = f.text.value.trim();
    if (!text) return;
    busy($("button", f), async () => {
      try {
        const r = await api(`/api/plans/${id}/steps`, { lines: [text], after: state.planSel ? [state.planSel] : [] });
        state.planSel = r.ids[0]; state.planForm = null; toast(r.message); loadPlan(id);
      } catch (err) { fail(err); }
    });
  });
  quickStepHint();
  drawPlanGraph();
  renderStepPanel();
}

function quickStepHint() {
  const sel = state.plan?.nodes.find((n) => n.id === state.planSel);
  const input = $("#quick-step input");
  if (input) input.placeholder = sel ? `Add a step after “${sel.title}”…` : state.plan?.nodes.length ? "Add a starting step… (select a step to add after it)" : "Add the first step… e.g. apply online by 27 Dec";
}

// Layered layout: a step sits one column after the latest step it waits for.
function layoutPlan(nodes, links) {
  const parents = new Map(nodes.map((n) => [n.id, []])), kids = new Map(nodes.map((n) => [n.id, []]));
  for (const [a, b] of links) if (parents.has(a) && parents.has(b)) { parents.get(b).push(a); kids.get(a).push(b); }
  const when = (n) => (n.due_at ? new Date(n.due_at).getTime() : Infinity);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const indeg = new Map(nodes.map((n) => [n.id, parents.get(n.id).length]));
  const queue = nodes.filter((n) => !indeg.get(n.id)).sort((a, b) => when(a) - when(b) || a.id - b.id).map((n) => n.id);
  const layer = new Map();
  while (queue.length) {
    const id = queue.shift();
    layer.set(id, Math.max(0, ...parents.get(id).map((p) => layer.get(p) + 1)));
    for (const k of kids.get(id)) { indeg.set(k, indeg.get(k) - 1); if (!indeg.get(k)) queue.push(k); }
  }
  const layers = [];
  for (const n of nodes) (layers[layer.get(n.id) ?? 0] ||= []).push(n.id);
  // order each column by where its parents sit (fewer crossing lines), then by date
  const pos = new Map();
  layers.forEach((col, li) => {
    const bary = (id) => { const ps = parents.get(id); return ps.length ? ps.reduce((s, p) => s + pos.get(p), 0) / ps.length : 1e9; };
    col.sort((a, b) => (li ? bary(a) - bary(b) : 0) || when(byId.get(a)) - when(byId.get(b)) || a - b);
    col.forEach((id, i) => pos.set(id, i));
  });
  return { layers: layers.filter(Boolean), parents, kids };
}

function ancestorsOf(id, parents) {
  const seen = new Set(), stack = [id];
  while (stack.length) for (const p of parents.get(stack.pop()) || []) if (!seen.has(p)) { seen.add(p); stack.push(p); }
  return seen;
}

function nodeState(n) {
  if (n.status === "done") return "done";
  if (n.overdue) return "late";
  return n.ready ? "ready" : "wait";
}

function drawPlanGraph() {
  const plan = state.plan, g = $("#graph");
  if (!plan || !g) return;
  if (!plan.nodes.length) {
    g.style.width = g.style.height = "";
    g.innerHTML = `<div class="graph-empty">🌱 <b>No steps yet.</b><br><span class="muted small">Add the first step above. Then select it to add what comes next, or split it into branches.</span></div>`;
    return;
  }
  const { layers, parents } = layoutPlan(plan.nodes, plan.links);
  const avail = $("#graph-scroll").clientWidth - 28;
  const L = layers.length, maxCol = Math.max(...layers.map((c) => c.length));
  // Left-to-right reads like a timeline; use it when the columns fit, else top-down (phones, long plans).
  const lrW = Math.floor((avail - 48 * (L - 1)) / L), tbW = Math.floor((avail - 10 * (maxCol - 1)) / maxCol);
  const wide = avail >= 640 && (lrW >= 150 || tbW < 128);
  let W, H, gx, gy;
  if (wide) { gx = 48; gy = 16; H = 76; W = Math.max(150, Math.min(200, lrW)); } else {
    gx = 10; gy = 38; H = 82; W = Math.max(124, Math.min(220, tbW));
  }
  const step = wide ? W + gx : H + gy, cross = wide ? H + gy : W + gx;
  const span = maxCol * cross - (wide ? gy : gx);
  const pos = new Map();
  const room = Math.max(span, avail);
  layers.forEach((col, li) => {
    // top-down: rows with fewer steps get wider cards, so titles are not cut off
    const w = wide ? W : Math.max(W, Math.min(230, Math.floor((room - gx * (col.length - 1)) / col.length)));
    const c = wide ? cross : w + gx;
    const off = ((wide ? span : room) - (col.length * c - (wide ? gy : gx))) / 2;
    col.forEach((id, i) => {
      const along = li * step, across = off + i * c;
      pos.set(id, wide ? { x: along, y: across, w } : { x: across, y: along, w });
    });
  });
  const pad = 8;
  const width = (wide ? layers.length * step - gx : room) + pad * 2;
  const height = (wide ? span : layers.length * step - gy) + pad * 2;
  const byId = new Map(plan.nodes.map((n) => [n.id, n]));
  const sel = state.planSel, from = state.connectFrom;
  const blocked = from ? new Set([from, ...ancestorsOf(from, parents)]) : null;
  const related = sel ? new Set(plan.links.filter(([a, b]) => a === sel || b === sel).flat()) : null;
  const edges = plan.links.filter(([a, b]) => pos.has(a) && pos.has(b)).map(([a, b]) => {
    const p = pos.get(a), q = pos.get(b);
    let d;
    if (wide) {
      const x1 = p.x + W + pad, y1 = p.y + H / 2 + pad, x2 = q.x + pad - 2, y2 = q.y + H / 2 + pad, c = Math.max(22, (x2 - x1) / 2);
      d = `M${x1},${y1} C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`;
    } else {
      const x1 = p.x + p.w / 2 + pad, y1 = p.y + H + pad, x2 = q.x + q.w / 2 + pad, y2 = q.y + pad - 2, c = Math.max(14, (y2 - y1) / 2);
      d = `M${x1},${y1} C${x1},${y1 + c} ${x2},${y2 - c} ${x2},${y2}`;
    }
    const done = byId.get(a).status === "done";
    const hot = sel && (a === sel || b === sel);
    const kind = hot ? "hot" : done ? "done" : "base";
    return `<path d="${d}" class="edge ${kind} ${sel && !hot ? "dim" : ""}" marker-end="url(#arrow-${kind})"/>`;
  });
  g.style.width = `${width}px`;
  g.style.height = `${height}px`;
  g.classList.toggle("connecting", !!from);
  g.innerHTML = `<svg class="edges" width="${width}" height="${height}" aria-hidden="true">
      <defs>${["base", "done", "hot"].map((k) => `<marker id="arrow-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrow ${k}"/></marker>`).join("")}</defs>
      ${edges.join("")}</svg>
    ${plan.nodes.map((n) => {
      const p = pos.get(n.id), st = nodeState(n);
      const waits = (parents.get(n.id) || []).filter((x) => byId.get(x)?.status !== "done").length;
      const cls = ["pnode", `s-${st}`, `k-${n.kind}`, n.id === sel ? "sel" : "", sel && n.id !== sel && !related.has(n.id) ? "dim" : "",
        blocked ? (blocked.has(n.id) ? "nope" : "target") : ""].join(" ");
      const badge = { done: "✓", late: "!", ready: "", wait: "🔒" }[st];
      const sub = n.status === "done" ? `Done${n.done_note ? " · 📝 note" : ""}`
        : n.due_at ? `${esc(n.day)} · ${esc(n.time)}` : st === "wait" ? `after ${waits} step${waits > 1 ? "s" : ""}` : "No date";
      return `<button class="${cls}" data-node="${n.id}" style="left:${p.x + pad}px;top:${p.y + pad}px;width:${p.w}px;height:${H}px"
        ${blocked?.has(n.id) && n.id !== from ? "disabled" : ""} aria-pressed="${n.id === sel}"
        aria-label="${esc(n.title)}: ${st === "wait" ? `waiting on ${waits} step${waits > 1 ? "s" : ""}` : { done: "done", late: "overdue", ready: "ready now" }[st]}">
        <span class="pn-badge">${badge}</span>
        <span class="pn-title">${esc(n.title)}</span>
        <span class="pn-when">${sub}</span>
      </button>`;
    }).join("")}`;
  $$(".pnode", g).forEach((b) => b.addEventListener("click", () => onNodeClick(+b.dataset.node)));
  // keep the step that matters in view when the graph is wider or taller than the screen
  const focus = $(".pnode.sel", g) || $(".pnode.s-late", g) || $(".pnode.s-ready", g);
  const sc = $("#graph-scroll");
  if (focus && (sc.scrollWidth > sc.clientWidth || sc.scrollHeight > sc.clientHeight)) {
    const fx = focus.offsetLeft + focus.offsetWidth / 2, fy = focus.offsetTop + focus.offsetHeight / 2;
    const offX = fx < sc.scrollLeft || fx > sc.scrollLeft + sc.clientWidth;
    const offY = fy < sc.scrollTop || fy > sc.scrollTop + sc.clientHeight;
    if (offX || offY || !g.dataset.placed) sc.scrollTo({ left: fx - sc.clientWidth / 2, top: Math.max(0, fy - sc.clientHeight / 3) });
  }
  g.dataset.placed = "1";
  const banner = $("#connect-banner");
  if (from) {
    banner.hidden = false;
    banner.innerHTML = `<span>🔗 Tap the step that comes <b>after</b> “${esc(byId.get(from)?.title)}”.</span><button class="btn sm" id="connect-cancel">Cancel</button>`;
    $("#connect-cancel").addEventListener("click", () => { state.connectFrom = null; drawPlanGraph(); });
  } else banner.hidden = true;
}

async function onNodeClick(id) {
  const from = state.connectFrom;
  if (from) {
    if (id === from) { state.connectFrom = null; drawPlanGraph(); return; }
    try {
      toast((await api("/api/links/add", { from, to: id })).message);
      state.connectFrom = null; state.planSel = id; loadPlan(state.planId);
    } catch (e) { fail(e); }
    return;
  }
  state.planSel = state.planSel === id ? null : id;
  state.planForm = null;
  drawPlanGraph();
  renderStepPanel();
  quickStepHint();
  if (state.planSel && matchMedia("(max-width: 899px)").matches) $("#step-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

const noteForm = (val, label) => `
  <textarea class="field" id="sp-note" rows="3" maxlength="1000" placeholder="What happened? e.g. got roll no. 778812, centre: Pune">${esc(val)}</textarea>
  <div class="sp-row"><button class="btn sm" data-f="">Cancel</button><button class="btn primary sm" id="sp-note-save">${label}</button></div>`;
const stepForm = (ph, label) => `
  <input class="field" id="sp-step" maxlength="200" placeholder="${esc(ph)}">
  <p class="muted small">Add a date in plain words if it has one (<i>fri 5pm</i>, <i>by 20 Dec</i>) and you'll get reminders for it.</p>
  <div class="sp-row"><button class="btn sm" data-f="">Cancel</button><button class="btn primary sm" id="sp-step-go">${label}</button></div>`;
const connChip = (x, from, to) => `<span class="conn-chip s-${nodeState(x)}"><button data-pick="${x.id}">${esc(x.title)}</button><button class="x" data-unlink="${from}-${to}" title="Disconnect" aria-label="Disconnect ${esc(x.title)}">×</button></span>`;

function renderStepPanel() {
  const panel = $("#step-panel"), plan = state.plan;
  if (!panel || !plan) return;
  const n = plan.nodes.find((x) => x.id === state.planSel);
  if (!n) {
    const ready = plan.nodes.filter((x) => x.ready && x.status === "active");
    panel.innerHTML = `<div class="sp-empty">
      <div class="big">👆</div><b>Select a step</b>
      <p class="muted small">Then mark it done with a note, add what comes next, split it into branches, or connect it to another step.</p></div>
      ${ready.length ? `<div class="sp-sec"><div class="sp-label">Ready now</div>${ready.map((r) => `<button class="sp-link" data-pick="${r.id}"><span>➡️ ${esc(r.title)}</span><span class="muted small">${r.due_at ? esc(r.due_rel) : "no date"}</span></button>`).join("")}</div>` : ""}`;
    $$("[data-pick]", panel).forEach((b) => b.addEventListener("click", () => onNodeClick(+b.dataset.pick)));
    return;
  }
  const byId = new Map(plan.nodes.map((x) => [x.id, x]));
  const before = plan.links.filter(([, b]) => b === n.id).map(([a]) => byId.get(a)).filter(Boolean);
  const after = plan.links.filter(([a]) => a === n.id).map(([, b]) => byId.get(b)).filter(Boolean);
  const st = nodeState(n);
  const open = before.filter((b) => b.status !== "done").length;
  const stLabel = { done: '<span class="pill found">✓ Done</span>', ready: '<span class="pill ready">Ready now</span>',
    late: '<span class="pill late">Overdue</span>', wait: `<span class="pill">🔒 Waiting on ${open}</span>` }[st];
  const { parents } = layoutPlan(plan.nodes, plan.links);
  const anc = ancestorsOf(n.id, parents);
  const joinOpts = plan.nodes.filter((x) => x.id !== n.id && !anc.has(x.id)).map((x) => `<option value="${x.id}">${esc(x.title)}</option>`).join("");
  const form = state.planForm;
  panel.innerHTML = `
    <div class="sp-head k-${esc(n.kind)}">
      <div class="sp-kind"><span class="dot"></span>${esc(KIND_LABEL[n.kind] || n.kind)}</div>
      <button class="icon-btn" id="sp-close" aria-label="Close">${icon("close")}</button>
    </div>
    <h3 class="sp-title">${esc(n.title)}</h3>
    <div class="sp-meta">${stLabel}<span class="muted small">${n.status === "done" && n.done_text ? `finished ${esc(n.done_text)}` : n.due_at ? `${esc(n.due_text)} · ${esc(n.due_rel)}` : "No date, so no reminders"}</span></div>
    ${n.status === "done" ? `
      <div class="sp-sec"><div class="sp-label">Note</div>
        ${form === "note" ? noteForm(n.done_note || "", "Save note") : `${n.done_note ? `<div class="sp-note">${esc(n.done_note)}</div>` : '<p class="muted small">No note yet.</p>'}
        <div class="sp-row"><button class="btn sm" data-f="note">${icon("note")} ${n.done_note ? "Edit note" : "Add a note"}</button>
          <button class="btn sm" id="sp-undo">${icon("undo")} Not done yet</button></div>`}</div>`
    : `
      <div class="sp-sec">
        ${form === "done" ? noteForm("", `${icon("check")} Mark done`) : `<div class="sp-row">
          <button class="btn primary sm" id="sp-done">${icon("check")} Done</button>
          <button class="btn sm" data-f="done">📝 Done with note</button></div>`}
        ${st === "wait" && form !== "done" ? '<p class="muted small">You can still finish it early.</p>' : ""}
      </div>`}
    <div class="sp-sec"><div class="sp-label">What comes next</div>
      ${form === "next" ? stepForm("Next step, e.g. upload documents by 20 Dec", "Add step")
      : form === "before" ? stepForm("Step that has to happen first", "Insert before")
      : form === "branch" ? `
        <textarea class="field" id="sp-lines" rows="3" placeholder="One branch per line; they run side by side:&#10;Revise maths&#10;Get medical certificate fri"></textarea>
        <label class="field-label">Join them back into (optional)
          <select class="field" id="sp-join"><option value="">No, leave them open</option>${joinOpts}</select></label>
        <div class="sp-row"><button class="btn sm" data-f="">Cancel</button><button class="btn primary sm" id="sp-branch-go">${icon("branch")} Create branches</button></div>`
      : `<div class="sp-actions">
        <button class="sp-act" data-f="next"><span class="sa-ico">${icon("plus")}</span><b>Add next step</b><small>Comes right after this</small></button>
        <button class="sp-act" data-f="branch"><span class="sa-ico">${icon("branch")}</span><b>Split into branches</b><small>Several steps side by side</small></button>
        <button class="sp-act" id="sp-connect"><span class="sa-ico">${icon("link")}</span><b>Connect to a step</b><small>Tap one that comes after</small></button>
        <button class="sp-act" data-f="before"><span class="sa-ico">${icon("left")}</span><b>Insert before</b><small>Something that comes first</small></button>
      </div>`}
    </div>
    <div class="sp-sec"><div class="sp-label">Connections</div>
      ${before.length || after.length ? "" : '<p class="muted small">Not connected yet.</p>'}
      ${before.length ? `<div class="sp-conn"><span class="muted small">Comes after</span>${before.map((b) => connChip(b, b.id, n.id)).join("")}</div>` : ""}
      ${after.length ? `<div class="sp-conn"><span class="muted small">Leads to</span>${after.map((b) => connChip(b, n.id, b.id)).join("")}</div>` : ""}
    </div>
    <div class="sp-foot">
      ${n.due_at ? '<button class="btn ghost sm" id="sp-cal">📅 Show in calendar</button>' : "<span></span>"}
      ${FEAT.edit ? '<button class="btn ghost sm" id="sp-edit">✏️ Edit</button>' : ""}
      <button class="btn ghost sm danger" id="sp-remove">${FEAT.edit ? "Remove…" : "Remove from plan"}</button>
    </div>`;
  const id = state.planId, reload = () => loadPlan(id).catch(fail);
  const setForm = (f) => { state.planForm = f || null; renderStepPanel(); $("textarea, input", panel)?.focus(); };
  $("#sp-close").addEventListener("click", () => onNodeClick(n.id));
  $$("[data-f]", panel).forEach((b) => b.addEventListener("click", () => setForm(b.dataset.f)));
  $("#sp-done")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
    try {
      const r = await markDone(n.id, {});
      if (!r) return;
      toast(r.message, { label: "📝 Add a note", run: () => { state.planSel = n.id; state.planForm = "note"; renderStepPanel(); } });
      reload();
    } catch (err) { fail(err); }
  }));
  $("#sp-undo")?.addEventListener("click", async () => {
    try { const r = await markUndo(n.id); if (r) { toast(r.message); reload(); } } catch (err) { fail(err); }
  });
  $("#sp-note-save")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
    const note = $("#sp-note", panel).value.trim();
    try {
      const r = n.status === "done" ? await api(`/api/items/${n.id}/note`, { note }) : await markDone(n.id, { note });
      if (!r) return;
      toast(r.message);
      state.planForm = null; reload();
    } catch (err) { fail(err); }
  }));
  const submitStep = (e) => busy($("#sp-step-go", panel), async () => {
    e?.preventDefault();
    const text = $("#sp-step", panel).value.trim();
    if (!text) return;
    const body = form === "before"
      ? { lines: [text], after: before.map((b) => b.id), before: n.id, replace_link: true }
      : { lines: [text], after: [n.id] };
    try {
      const r = await api(`/api/plans/${id}/steps`, body);
      toast(r.message); state.planForm = null; state.planSel = r.ids[0]; reload();
    } catch (err) { fail(err); }
  });
  $("#sp-step-go")?.addEventListener("click", submitStep);
  $("#sp-step")?.addEventListener("keydown", (e) => { if (e.key === "Enter") submitStep(e); });
  $("#sp-branch-go")?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
    const lines = $("#sp-lines", panel).value, join = $("#sp-join", panel).value;
    try {
      const r = await api(`/api/plans/${id}/steps`, { mode: "branch", lines, after: [n.id], before: join ? +join : null });
      toast(r.message); state.planForm = null; reload();
    } catch (err) { fail(err); }
  }));
  $("#sp-connect")?.addEventListener("click", () => {
    state.connectFrom = n.id; drawPlanGraph();
    $("#connect-banner").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  $$("[data-unlink]", panel).forEach((b) => b.addEventListener("click", async () => {
    const [from, to] = b.dataset.unlink.split("-").map(Number);
    try { toast((await api("/api/links/remove", { from, to })).message); reload(); } catch (err) { fail(err); }
  }));
  $$("[data-pick]", panel).forEach((b) => b.addEventListener("click", () => onNodeClick(+b.dataset.pick)));
  $("#sp-cal")?.addEventListener("click", () => { const d = istYmdOf(n.due_at); state.calMonth = d.slice(0, 7); state.calSel = d; go("calendar"); });
  $("#sp-edit")?.addEventListener("click", async () => { try { editSheet(await api(`/api/items/${n.id}`), reload); } catch (err) { fail(err); } });
  $("#sp-remove").addEventListener("click", async () => {
    if (FEAT.edit) { try { removeStepSheet(await api(`/api/items/${n.id}`), reload); } catch (err) { fail(err); } return; }
    if (!confirm(n.due_at ? "Remove this step from the plan? It stays as a normal reminder." : "Remove this step? It has no date, so it will be deleted.")) return;
    try { toast((await api(`/api/items/${n.id}/unplan`, {})).message); state.planSel = null; reload(); } catch (err) { fail(err); }
  });
}

async function attachSheet(plan) {
  const { items } = await api("/api/items?status=active");
  const free = items.filter((i) => !i.plan_id);
  openSheet("＋ Add an existing reminder", free.length ? `
    <label class="field-label">Reminder<select id="att-item" class="field">${free.map((i) => `<option value="${i.id}">${esc(i.title)} · ${esc(i.day)}</option>`).join("")}</select></label>
    <label class="field-label">Comes after<select id="att-after" class="field"><option value="">Nothing (a starting step)</option>
      ${plan.nodes.map((n) => `<option value="${n.id}" ${n.id === state.planSel ? "selected" : ""}>${esc(n.title)}</option>`).join("")}</select></label>
    <div class="sheet-actions"><button class="btn" type="button" data-close>Cancel</button><button class="btn primary" type="button" id="att-go">Add to plan</button></div>`
    : '<p class="muted">Every reminder is already in a plan, or you have none yet. Use the box above the graph to add steps.</p>',
  (dlg, close) => {
    $("#att-go", dlg)?.addEventListener("click", (e) => busy(e.currentTarget, async () => {
      const after = $("#att-after", dlg).value, itemId = +$("#att-item", dlg).value;
      try {
        toast((await api(`/api/plans/${plan.id}/attach`, { item_id: itemId, after: after ? [+after] : [] })).message);
        close(); state.planSel = itemId; loadPlan(plan.id).catch(fail);
      } catch (err) { fail(err); }
    }));
  });
}

// ------------------------------------------------------------------ details, edits and deletes
let FEAT = {};   // what this backend supports (the app has all of it; the laptop dashboard may not yet)
const KIND_KEYS = ["reminder", "deadline", "exam", "bill", "renewal", "event"];

/** True while you're typing or a dialog is open: reloading now would wipe what you're doing. */
function userBusy() {
  if ($("#sheet")?.open) return true;
  if (state.tab === "plans" && (state.planForm || state.connectFrom)) return true;
  const editable = (el) => el && (el.tagName === "TEXTAREA" || el.tagName === "SELECT"
    || (el.tagName === "INPUT" && !["button", "submit", "checkbox", "radio", "range"].includes(el.type)));
  if (editable(document.activeElement)) return true;
  // text typed into a part of the page that a reload redraws (composers and filters are never redrawn)
  const tab = $(`.tab[data-tab="${state.tab}"]`);
  return Boolean(tab && $$("textarea, input", tab).some((el) => editable(el) && el.value.trim()
    && !el.closest(".composer, .ask-hero") && el.id !== "fact-filter"));
}
let reloadWanted = null;
/** Reload the screen now, or as soon as you stop typing / close the dialog. */
function safeReload(tab = state.tab) {
  if (tab !== state.tab) return;
  if (userBusy()) { reloadWanted = tab; return; }
  reloadWanted = null;
  load(tab);
}

/** A small question sheet. Resolves with the chosen button's value, or null. */
function ask(title, html, buttons) {
  return new Promise((resolve) => {
    let picked = null;
    openSheet(title, `${html}<div class="sheet-actions stack">
      ${buttons.map((b) => `<button class="btn ${b.cls || ""}" type="button" data-c="${b.v}">${b.label}</button>`).join("")}
      <button class="btn ghost" type="button" data-close>Cancel</button></div>`, (dlg, close) => {
      $$("[data-c]", dlg).forEach((b) => b.addEventListener("click", () => { picked = b.dataset.c; close(); }));
      dlg.addEventListener("close", () => resolve(picked), { once: true });
    }, { focus: false });
  });
}

const stepList = (steps) => `<ul class="choice-steps">${steps.map((s) => `<li>${esc(s.title)}</li>`).join("")}</ul>`;
const choose = (r) => ask(r.kind === "undo" ? "↩ Later steps are done" : "✓ Earlier steps aren't done",
  `<p class="sheet-sub">${esc(r.message)}</p>${stepList(r.steps)}`,
  [{ v: "all", label: esc(r.all_text), cls: "primary" }, { v: "only", label: esc(r.only_text) }]);

/** Done, asking first if steps before it in its plan are still open. Returns the answer, or null if cancelled. */
async function markDone(id, body = {}) {
  let r = await api(`/api/items/${id}/done`, body);
  if (r.needs_choice) {
    const cascade = await choose(r);
    if (!cascade) return null;
    r = await api(`/api/items/${id}/done`, { ...body, cascade });
  }
  return r;
}
async function markUndo(id) {
  let r = await api(`/api/items/${id}/undo`, {});
  if (r.needs_choice) {
    const cascade = await choose(r);
    if (!cascade) return null;
    r = await api(`/api/items/${id}/undo`, { cascade });
  }
  return r;
}

const undoAction = (token, reload) => token && { label: "↩ Undo", run: async () => {
  try { toast((await api("/api/undo", { token })).message); reload(); } catch (e) { fail(e); }
} };

async function deleteItem(d, reload) {
  const why = [];
  if (d.plan_id) why.push(d.before?.length && d.after?.length
    ? "It leaves its plan, and the steps before and after it get connected directly, so the order stays the same."
    : "It leaves its plan.");
  if (d.source === "fact") why.push("The fact stays in Memory; only its reminders go.");
  if (!why.length) why.push("Its reminders are removed too.");
  const buttons = d.recurrence && d.status === "active"
    ? [{ v: "once", label: `⏭️ Skip only ${esc(d.due_text)}` }, { v: "all", label: "🗑️ Delete it and every repeat", cls: "danger" }]
    : [{ v: "all", label: "🗑️ Delete", cls: "danger" }];
  const v = await ask(`Delete “${esc(d.title)}”?`, `<p class="sheet-sub">${why.map(esc).join("<br>")}</p>`, buttons);
  if (!v) return;
  try {
    const r = await api(`/api/items/${d.id}/delete`, { scope: v });
    toast(r.message, undoAction(r.undo, reload));
    reload();
  } catch (e) { fail(e); }
}

async function removeStepSheet(d, reload) {
  const v = await ask(`“${esc(d.title)}”`, `<p class="sheet-sub">${d.due_at
    ? "Take it out of the plan and keep it as a normal reminder, or delete it completely."
    : "It has no date, so taking it out of the plan deletes it."}${d.before?.length && d.after?.length ? "<br>Either way, the steps before and after it get connected directly." : ""}</p>`,
  d.due_at ? [{ v: "unplan", label: "🧭 Take out of plan, keep reminder" }, { v: "delete", label: "🗑️ Delete step", cls: "danger" }]
    : [{ v: "delete", label: "🗑️ Delete step", cls: "danger" }]);
  if (!v) return;
  try {
    if (v === "unplan") toast((await api(`/api/items/${d.id}/unplan`, {})).message);
    else { const r = await api(`/api/items/${d.id}/delete`, {}); toast(r.message, undoAction(r.undo, reload)); }
    state.planSel = null; reload();
  } catch (e) { fail(e); }
}

function showInCalendar(iso) {
  const d = istYmdOf(iso);
  state.calMonth = d.slice(0, 7); state.calSel = d;
  if (state.tab === "calendar") loadCalendar(true).catch(fail); else go("calendar");
}

/** Everything about one reminder, with what you can do to it. */
async function openItem(id, reload = () => safeReload()) {
  let d;
  try { d = await api(`/api/items/${id}`); } catch (e) { fail(e); return; }
  const pill = d.status === "done" ? '<span class="pill found">✓ Done</span>'
    : d.status === "cancelled" ? '<span class="pill">Deleted</span>'
    : d.locked ? '<span class="pill">🔒 Waiting on earlier steps</span>'
    : d.overdue ? '<span class="pill late">Overdue</span>' : '<span class="pill ready">Upcoming</span>';
  const facts = [["🕒", d.due_at ? `${esc(d.due_text)} <span class="muted">· ${esc(d.due_rel)}</span>` : "No date: a to-do inside its plan, so no reminders"]];
  if (d.recurrence) facts.push(["🔁", esc(d.recurrence)]);
  if (d.status === "done" && d.done_text) facts.push(["✓", `Finished ${esc(d.done_text)}`]);
  if (d.status === "active" && d.due_at) facts.push(["🔔", `Alerts: ${esc(leadText(d.ladder))}`]);
  if (d.priority) facts.push(["⚡", "Nag mode: keeps reminding until you tap Done"]);
  if (d.source === "fact") facts.push(["🧠", "Made from something you asked me to remember"]);
  const pings = d.pings?.length ? `<div class="dt-sec"><div class="sp-label">Coming pings</div>
    <ul class="dt-pings">${d.pings.slice(0, 6).map((p) => `<li><span>${esc(p.at)}</span><span class="muted small">${esc(p.rel)}</span></li>`).join("")}</ul></div>`
    : d.status === "active" && d.due_at && d.past ? '<p class="muted small">Its time has passed and no more pings are due. Edit it to set a new time, or mark it done.</p>' : "";
  const stepChip = (x) => `<button class="conn-chip s-${x.status === "done" ? "done" : "wait"}" type="button" data-step="${x.id}">${x.status === "done" ? "✓ " : ""}${esc(x.title)}</button>`;
  const plan = d.plan_id ? `<div class="dt-sec"><div class="sp-label">Plan</div>
    <button class="sp-link" type="button" data-a="plan"><span>🧭 ${esc(d.plan_title || "Plan")}</span><span class="muted small">Open ›</span></button>
    ${d.before?.length ? `<div class="sp-conn"><span class="muted small">Comes after</span>${d.before.map(stepChip).join("")}</div>` : ""}
    ${d.after?.length ? `<div class="sp-conn"><span class="muted small">Leads to</span>${d.after.map(stepChip).join("")}</div>` : ""}</div>` : "";
  const active = d.status === "active";
  const btn = (a, label, cls = "") => `<button class="btn ${cls}" type="button" data-a="${a}">${label}</button>`;
  const actions = active ? [
    btn("done", `${icon("check")} Done`, "primary"), btn("note", "📝 Done with note"), btn("edit", "✏️ Edit"),
    d.due_at ? btn("snooze1", "⏰ In 1 hour") : "", d.due_at ? btn("tomorrow", "🌅 Tomorrow 9am") : "",
    !d.plan_id && !d.recurrence ? btn("addplan", "🧭 Add to plan") : "",
    d.due_at ? btn("cal", "📅 In calendar") : "", btn("delete", "🗑️ Delete", "danger"),
  ] : d.status === "done" ? [
    btn("undo", `${icon("undo")} Not done yet`), btn("notedone", d.done_note ? "📝 Edit note" : "📝 Add a note"), btn("edit", "✏️ Edit"),
    d.due_at ? btn("cal", "📅 In calendar") : "", btn("delete", "🗑️ Delete", "danger"),
  ] : [];
  openSheet(`${d.icon} ${esc(KIND_LABEL[d.kind] || d.kind)}`, `
    <h3 class="dt-title">${esc(d.title)}</h3>
    <div class="sp-meta">${pill}</div>
    <div class="dt-facts">${facts.map(([i, t]) => `<div><span class="dt-i" aria-hidden="true">${i}</span><span>${t}</span></div>`).join("")}</div>
    ${d.done_note ? `<div class="sp-note">📝 ${esc(d.done_note)}</div>` : ""}
    ${pings}${plan}
    <div class="dt-actions">${actions.join("")}</div>`, (dlg, close) => {
    const on = (a, fn) => $(`[data-a=${a}]`, dlg)?.addEventListener("click", (e) => busy(e.currentTarget, fn));
    const after = (r) => { if (!r) return; close(); toast(r.message); reload(); };
    on("done", async () => {
      try {
        const r = await markDone(d.id, {});
        if (!r) return;
        close(); reload();
        toast(r.message, { label: "📝 Add a note", run: () => noteSheet(d.id, d.title, "", reload, true) });
      } catch (e) { fail(e); }
    });
    on("note", async () => noteSheet(d.id, d.title, "", reload));
    on("notedone", async () => noteSheet(d.id, d.title, d.done_note || "", reload, true));
    on("undo", async () => { try { after(await markUndo(d.id)); } catch (e) { fail(e); } });
    on("edit", async () => editSheet(d, reload));
    on("snooze1", async () => { try { after(await api(`/api/items/${d.id}/snooze`, { minutes: 60 })); } catch (e) { fail(e); } });
    on("tomorrow", async () => { try { after(await api(`/api/items/${d.id}/snooze`, { preset: "tomorrow" })); } catch (e) { fail(e); } });
    on("addplan", async () => addToPlanSheet(d.id, d.title, reload));
    on("plan", async () => { close(); openPlan(d.plan_id, d.id); });
    on("cal", async () => { close(); showInCalendar(d.due_at); });
    on("delete", async () => deleteItem(d, reload));
    $$("[data-step]", dlg).forEach((b) => b.addEventListener("click", () => openItem(b.dataset.step, reload)));
  }, { focus: false });
}

/** Change a reminder. The app checks the plan's order and asks before moving later steps. */
function editSheet(d, reload) {
  const active = d.status === "active", inPlan = Boolean(d.plan_id);
  const today = todayYmd();
  const kindOpts = KIND_KEYS.map((k) => `<option value="${k}" ${k === d.kind ? "selected" : ""}>${esc(KIND_LABEL[k] || k)}</option>`).join("");
  const reps = [["none", "Doesn't repeat"], ["daily", "Every day"], ["weekly", "Every week, same day"], ["monthly", "Every month, same date"], ["yearly", "Every year"]];
  const repOpts = (d.repeat === "custom" ? `<option value="keep" selected>Keep: ${esc(d.recurrence)}</option>` : "")
    + reps.map(([v, l]) => `<option value="${v}" ${v === d.repeat ? "selected" : ""}>${l}</option>`).join("");
  const leads = Array.isArray(d.lead_times) && d.lead_times.length ? d.lead_times.join(" ") : "";
  openSheet("✏️ Edit", `
    <label class="field-label">Title <input class="field" id="ed-title" maxlength="200" value="${esc(d.title)}"></label>
    ${active ? `
      <div class="ed-when" id="ed-when">
        <label class="field-label">Date <input class="field" type="date" id="ed-date" value="${esc(d.date)}" min="${today}"></label>
        <label class="field-label">Time <input class="field" type="time" id="ed-time" value="${esc(d.hhmm || "09:00")}"></label>
      </div>
      ${inPlan ? `<label class="check"><input type="checkbox" id="ed-nodate" ${d.due_at ? "" : "checked"}> No date (just a to-do in the plan)</label>` : ""}
      ${inPlan && d.earliest ? `<p class="muted small ed-hint">⛓️ Comes after a step on ${esc(d.earliest)}, so it can't be earlier than that.</p>` : ""}
      ${inPlan && d.latest ? `<p class="muted small ed-hint">⛓️ The next step is on ${esc(d.latest)}. Going past it offers to move the later steps too.</p>` : ""}
      ${inPlan ? "" : `<label class="field-label">Repeat <select class="field" id="ed-repeat">${repOpts}</select></label>`}
      <details class="ed-more" ${d.lead_times?.length || d.priority ? "open" : ""}><summary>Type, alerts and nag</summary>
        <label class="field-label">Type <select class="field" id="ed-kind">${kindOpts}</select></label>
        <label class="field-label">Alerts before it <input class="field" id="ed-leads" value="${esc(leads)}" placeholder="Usual ones for its type" autocapitalize="off"></label>
        <p class="muted small">Like <i>3d 1d 3h</i>, <i>30m</i> or <i>@09:00</i> (that time on the day). Leave empty for the usual ones.</p>
        <label class="check"><input type="checkbox" id="ed-nag" ${d.priority ? "checked" : ""}> ⚡ Nag me every couple of hours until it's done</label>
      </details>`
    : '<p class="muted small">It\'s done, so only the title and note can change. Use “Not done yet” to change its date.</p>'}
    <label class="field-label">Note <textarea class="field" id="ed-note" rows="2" maxlength="1000" placeholder="Anything to remember about it">${esc(d.done_note || "")}</textarea></label>
    <div id="ed-warn"></div>
    <div class="sheet-actions"><button class="btn" type="button" data-close>Cancel</button>
      <button class="btn primary" type="button" id="ed-save">Save</button></div>`, (dlg, close) => {
    const noDate = $("#ed-nodate", dlg);
    const syncDate = () => { if (noDate) $("#ed-when", dlg).classList.toggle("off", noDate.checked); };
    noDate?.addEventListener("change", syncDate);
    syncDate();
    const save = async (shift = false) => {
      const changes = { title: $("#ed-title", dlg).value, note: $("#ed-note", dlg).value };
      if (active) {
        const none = Boolean(noDate?.checked);
        changes.date = none ? "" : $("#ed-date", dlg).value;
        if (!none) {
          if (!changes.date) { toast("⚠️ Pick a date."); return; }
          changes.time = $("#ed-time", dlg).value || "09:00";
        }
        if ($("#ed-repeat", dlg)) changes.repeat = $("#ed-repeat", dlg).value;
        changes.kind = $("#ed-kind", dlg).value;
        const lt = $("#ed-leads", dlg).value.trim();
        changes.lead_times = lt ? lt.split(/[\s,]+/).filter(Boolean) : null;
        changes.priority = $("#ed-nag", dlg).checked;
      }
      try {
        const r = await api(`/api/items/${d.id}/edit`, { changes, shift });
        if (r.needs_shift) {
          $("#ed-warn", dlg).innerHTML = `<div class="warn-box"><b>⚠️ ${esc(r.message)}</b>
            <div class="sheet-actions stack"><button class="btn primary" type="button" id="ed-shift">⏩ ${esc(r.shift_text)}</button>
            <button class="btn" type="button" id="ed-other">Pick another date</button></div></div>`;
          $("#ed-shift", dlg).addEventListener("click", (e) => busy(e.currentTarget, () => save(true)));
          $("#ed-other", dlg).addEventListener("click", () => { $("#ed-warn", dlg).innerHTML = ""; $("#ed-date", dlg).focus(); });
          $("#ed-warn", dlg).scrollIntoView({ behavior: "smooth", block: "nearest" });
          return;
        }
        close(); toast(r.message); reload();
      } catch (e) { fail(e); }
    };
    $("#ed-save", dlg).addEventListener("click", (e) => busy(e.currentTarget, () => save(false)));
  }, { focus: false });
}

/** A remembered fact: the whole text, its date and reminders, edit and forget. */
function openFact(f) {
  if (!f) return;
  openSheet(f.sensitive ? "🔒 Private note" : "🧠 Remembered", `
    <div class="fact-full">${esc(f.text)}</div>
    <div class="dt-facts">
      ${f.date ? `<div><span class="dt-i">📅</span><span>${esc(f.date)}</span></div>` : ""}
      ${f.item_id ? '<div><span class="dt-i">🔔</span><span>Reminders are on</span></div>' : ""}
      ${f.sensitive ? '<div><span class="dt-i">🔒</span><span>Never sent to cloud AI</span></div>' : ""}
      <div><span class="dt-i">🗓️</span><span class="muted">Saved ${esc(f.saved)}</span></div></div>
    <div class="dt-actions">
      <button class="btn primary" type="button" data-a="edit">✏️ Edit</button>
      ${f.item_id ? '<button class="btn" type="button" data-a="rem">🔔 Its reminder</button>' : ""}
      <button class="btn danger" type="button" data-a="forget">🗑️ Forget</button></div>`, (dlg) => {
    $("[data-a=edit]", dlg).addEventListener("click", () => editFact(f));
    $("[data-a=rem]", dlg)?.addEventListener("click", () => openItem(f.item_id, () => loadMemory().catch(fail)));
    $("[data-a=forget]", dlg).addEventListener("click", () => forgetFact(f));
  }, { focus: false });
}

function editFact(f) {
  openSheet("✏️ Edit note", `
    <textarea class="field" id="fe-text" rows="4" maxlength="2000">${esc(f.text)}</textarea>
    <p class="muted small">A date in the text (like <i>expires 12 March 2029</i>) sets reminders. Change it and they move; take it out and they're removed.</p>
    <label class="check"><input type="checkbox" id="fe-private" ${f.sensitive ? "checked" : ""}> 🔒 Private: never send it to cloud AI</label>
    <div class="sheet-actions"><button class="btn" type="button" data-close>Cancel</button>
      <button class="btn primary" type="button" id="fe-save">Save</button></div>`, (dlg, close) => {
    $("#fe-save", dlg).addEventListener("click", (e) => busy(e.currentTarget, async () => {
      try {
        const r = await api(`/api/facts/${f.id}/edit`, { text: $("#fe-text", dlg).value, sensitive: $("#fe-private", dlg).checked });
        close(); toast(r.message); loadMemory().catch(fail);
      } catch (err) { fail(err); }
    }));
  }, { focus: false });
}

async function forgetFact(f) {
  if (!f) return;
  const v = await ask("Forget this?", `<div class="fact-full small">${esc(f.text)}</div>
    <p class="sheet-sub">${f.item_id ? "Its reminders are removed too. " : ""}This can't be undone.</p>`, [{ v: "yes", label: "🗑️ Forget", cls: "danger" }]);
  if (!v) return;
  try { toast((await api(`/api/facts/${f.id}/forget`, {})).message); loadMemory().catch(fail); } catch (e) { fail(e); }
}

const LOADERS = { home: loadHome, calendar: () => loadCalendar(true), reminders: loadReminders, plans: loadPlans, watchers: loadWatchers, memory: loadMemory, status: loadStatus };
const DATA_BOX = { home: "#home-data", calendar: "#day-agenda", reminders: "#rem-data", plans: "#plans-data", watchers: "#watch-data", memory: "#mem-data", status: "#status-data" };
async function load(tab) {
  try { await LOADERS[tab](); } catch (e) {
    fail(e);
    if (e instanceof AuthError) return;
    // Never leave a loading skeleton spinning forever.
    const box = $(DATA_BOX[tab]);
    box.innerHTML = `<div class="card bubble hint">⚠️ Couldn't load this: ${esc(e.message)}
      <button class="btn sm" style="margin-left:8px" type="button">Retry</button></div>`;
    $("button", box).addEventListener("click", () => load(tab));
  }
}


async function boot() {
  applyTheme(localStorage.getItem("nudge-theme") || "auto");
  $("#theme-btn").addEventListener("click", () => {
    const cur = localStorage.getItem("nudge-theme") || "auto";
    applyTheme(THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length]);
  });
  let me;
  try { me = await api("/api/me"); } catch (e) { if (!(e instanceof AuthError)) toast(`⚠️ ${esc(e.message)}`); return; }
  if (me.tz) TZ = me.tz;
  if (me.now_iso) SKEW = new Date(me.now_iso).getTime() - Date.now();
  if (me.tz_label) $(".tz-label").textContent = me.tz_label;
  FEAT = me.features || {};
  if (me.local) $("#ask-note").textContent = "🔒 Private notes never leave this device. Others may go to your AI helper, if you added a key, to word the answer.";
  LOCAL()?.setup?.({ TABS, ICONS });
  $("#login").hidden = true;
  $("#app").hidden = false;
  buildNav();
  $("#refresh-btn").innerHTML = icon("refresh");
  $("#status-btn").innerHTML = icon("status");
  $("#status-btn").addEventListener("click", () => go("status"));
  if (FEAT.search) {
    const sb = $("#search-btn");
    sb.hidden = false;
    sb.innerHTML = icon("search");
    sb.addEventListener("click", () => openSearch());
    document.addEventListener("keydown", (e) => {
      const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); openSearch(); }
    });
  }
  window.addEventListener("resize", () => { if (state.tab === "plans" && state.plan) drawPlanGraph(); });
  $("#refresh-btn").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.classList.add("spin"); await load(state.tab); b.classList.remove("spin");
  });

  buildClockFace();
  setupCalendar();
  makeComposer($("#home-composer"), {
    placeholder: "Tell me anything…",
    chips: ["pay rent on 5th of every month 10am", "plan Goa trip: book tickets fri, then pack bag and buy snacks, then leave sat 6am", "submit form by 15th Jan 11:59pm", "remember my passport expires on 12 March 2029", "tell me when the CUET UG 2027 exam date is announced"]
      .filter((c) => !(noWatchers() && c.startsWith("tell me when"))),
    onSaved: loadHome,
  });
  makeComposer($("#rem-composer"), { placeholder: "Add a reminder… e.g. kal subah 7 baje gym", onSaved: loadReminders });
  makeComposer($("#watch-composer"), {
    placeholder: "What are you waiting for?",
    chips: ["JEE Main 2027 session 2 exam date is announced", "CUET UG 2027 results are out"],
    prefix: (t) => (/^(tell|notify|alert|ping|let me know|lmk|watch|track|monitor|keep an eye)/i.test(t) ? t : `tell me when ${t}`),
    onSaved: loadWatchers,
  });
  makeComposer($("#mem-composer"), {
    placeholder: "Remember something… (start with secret: for private facts)",
    prefix: (t) => (/^(remember|note|save|store|fyi|fact|secret|sensitive)\b/i.test(t) ? t : `remember ${t}`),
    onSaved: loadMemory,
  });
  $("#ask-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = $("#ask-input").value.trim();
    if (!q) return;
    const btn = $("button", e.currentTarget);
    $("#ask-answer").innerHTML = '<div class="bubble hint">Thinking…</div>';
    await busy(btn, async () => {
      try { $("#ask-answer").innerHTML = `<div class="bubble">${(await api("/api/ask", { question: q })).html}</div>`; }
      catch (err) { $("#ask-answer").innerHTML = ""; fail(err); }
    });
  });
  $("#fact-filter").addEventListener("input", renderFacts);
  $$("#fact-kind button").forEach((b) => b.addEventListener("click", () => {
    state.factKind = b.dataset.v;
    $$("#fact-kind button").forEach((x) => x.classList.toggle("on", x === b));
    renderFacts();
  }));
  $$("#rem-status button").forEach((b) => b.addEventListener("click", () => {
    state.remStatus = b.dataset.v;
    $$("#rem-status button").forEach((x) => x.classList.toggle("on", x === b));
    loadReminders();
  }));

  window.addEventListener("hashchange", () => {
    const t = location.hash.slice(1);
    if (TABS.some((x) => x.id === t) && t !== state.tab) go(t, false);
  });
  const initial = location.hash.slice(1);
  go(TABS.some((t) => t.id === initial) ? initial : "home", false);
  tickClock();
  setInterval(tickClock, 1000);
  // gentle auto-refresh while the page is visible and nobody is typing
  setInterval(() => {
    if (document.visibilityState === "visible" && !userBusy()) load(state.tab);
  }, 60000);
  setInterval(() => { if (reloadWanted && !userBusy()) safeReload(reloadWanted); }, 1500);
  $("#next-up").addEventListener("click", (e) => {
    if (FEAT.detail && state.nextUp && e.target.closest(".nu-main, .countdown")) openItem(state.nextUp.id, loadHome);
  });
  const sw = LOCAL() ? LOCAL().serviceWorker : "/sw.js";
  if (sw && "serviceWorker" in navigator) navigator.serviceWorker.register(sw).catch(() => {});
  LOCAL()?.started?.();
}

function start() {
  // The app build marks itself with <meta name="nudge-mode" content="local"> and loads its on-device API separately.
  const wantsLocal = document.querySelector('meta[name="nudge-mode"]')?.content === "local";
  if (wantsLocal && !LOCAL()) { window.addEventListener("nudge-local-ready", start, { once: true }); return; }
  boot();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();

// ------------------------------------------------------------------ swipe, search, progress, guide
// Swipe a reminder on a phone: right = done, left = snooze 1 hour. (Touch only; the buttons still work.)
function addSwipe(wrap, row, { left, right }) {
  let x0 = null, y0 = 0, dx = 0, axis = null, pid = null;
  const reset = () => { row.style.transform = ""; row.style.transition = ""; wrap.classList.remove("sw-right", "sw-left", "sw-go"); };
  row.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || e.target.closest("button, a, input, textarea")) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; axis = null; pid = e.pointerId;
  });
  row.addEventListener("pointermove", (e) => {
    if (x0 === null || e.pointerId !== pid) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (axis === null && (Math.abs(mx) > 10 || Math.abs(my) > 10)) axis = Math.abs(mx) > Math.abs(my) * 1.4 ? "x" : "y";
    if (axis !== "x") return;
    dx = Math.max(-150, Math.min(150, mx));
    row.style.transition = "none";
    row.style.transform = `translateX(${dx}px)`;
    wrap.classList.toggle("sw-right", dx > 0);
    wrap.classList.toggle("sw-left", dx < 0);
    const ready = Math.abs(dx) > 90;
    if (ready && !wrap.classList.contains("sw-go")) haptic(8);
    wrap.classList.toggle("sw-go", ready);
  });
  const end = async (e) => {
    if (x0 === null || e.pointerId !== pid) return;
    x0 = null;
    if (axis !== "x") return;
    row.dataset.swiped = "1";
    setTimeout(() => { delete row.dataset.swiped; }, 400);
    const act = Math.abs(dx) > 90 ? (dx > 0 ? right : left) : null;
    row.style.transition = "transform .2s ease";
    row.style.transform = act ? `translateX(${dx > 0 ? 105 : -105}%)` : "";
    if (!act) { setTimeout(reset, 220); return; }
    try { await act(); } catch (err) { fail(err); reset(); }
  };
  row.addEventListener("pointerup", end);
  row.addEventListener("pointercancel", end);
}

// "2 of 5 done today" ring in the clock card
function renderDayProgress(c) {
  const el = $("#day-progress");
  if (!el) return;
  if (c.done_today === undefined) { el.hidden = true; return; }
  const left = (c.today || 0) + (c.overdue || 0), done = c.done_today || 0, total = done + left;
  if (!total) { el.hidden = true; return; }
  const pct = Math.round((done / total) * 100);
  const C = 2 * Math.PI * 15;
  el.hidden = false;
  el.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="trk" cx="18" cy="18" r="15"/>
      <circle class="bar" cx="18" cy="18" r="15" stroke-dasharray="${(C * pct) / 100} ${C}"/></svg>
    <span>${left ? `<b>${done}</b> of ${total} done today` : "🎉 All done for today"}</span>`;
  el.setAttribute("aria-label", `${done} of ${total} done today`);
  el.classList.toggle("all-done", !left);
}

// Suggestions that use your own reminders, so the commands are easy to discover
function smartChips(d) {
  const name = (t) => t.split(/\s+/).slice(0, 3).join(" ").replace(/[.,:;]+$/, "").toLowerCase();
  const out = [];
  if (d.overdue?.[0]) out.push({ text: `done with ${name(d.overdue[0].title)}`, smart: true });
  if (d.today?.[0]) out.push({ text: `snooze ${name(d.today[0].title)} for 1 hour`, smart: true });
  const later = d.week?.[0] || d.later?.[0];
  if (later) out.push({ text: `move ${name(later.title)} to tomorrow 6pm`, smart: true });
  out.push({ text: new Date().getHours() >= 17 ? "what's on tomorrow?" : "what's on today?", smart: true });
  if (d.counts?.active) out.push({ text: "what's my week look like?", smart: true });
  const examples = ["kal subah 7 baje gym", "pay rent on 5th of every month 10am", "plan Goa trip: book tickets fri, then pack bag and buy snacks, then leave sat 6am",
    "remember my passport expires on 12 March 2029"];
  if (!noWatchers()) examples.push("tell me when the CUET UG 2027 exam date is announced");
  return [...out, ...examples.map((text) => ({ text }))];
}

const SAY = [
  ["➕ Add", ["call mom tomorrow 6pm", "kal shaam 6 baje doctor", "gym every weekday 7am", "pay rent on 5th of every month 10am",
    "submit report by end of month", "check oven in 1 hour 30 minutes", "har somvar 7 baje yoga", "team sync every other tuesday 11am"]],
  ["✏️ Change", ["done with rent", "move dentist to friday 5pm", "postpone report by 2 days", "snooze laundry for 30 min", "cancel gym"]],
  ["❓ Ask", ["what's on tomorrow?", "what's my week look like?", "anything overdue?", "when is my dentist?", "what's next?"]],
  ["🧭 Plans", ["plan Goa trip: book tickets fri, then pack bag and buy snacks, then leave sat 6am"]],
  ["🧠 Remember", ["remember my passport expires on 12 March 2029", "secret: the spare key is in the blue box"]],
  ["👀 Watch", ["tell me when the CUET UG 2027 exam date is announced"]],
];
function sayGuide(fill) {
  const groups = SAY.filter(([h]) => !(h.includes("Watch") && noWatchers()));
  openSheet("💡 What can I say?", `
    <p class="muted small">Type it the way you'd say it. Tap an example to try it. Nothing changes until you press the button on the card.</p>
    ${groups.map(([h, list]) => `<div class="say-group"><h3>${h}</h3><div class="say-list">
      ${list.map((t) => `<button class="say" type="button">${esc(t)}</button>`).join("")}</div></div>`).join("")}
    <p class="muted small say-tip">Hindi works too: <i>aaj, kal, parso, subah, dopahar, shaam, raat, 7 baje, har somvar, 5 tarikh, ho gaya</i>.</p>`,
  (dlg, close) => $$(".say", dlg).forEach((b) => b.addEventListener("click", () => { close(); fill(b.textContent); })), { focus: false });
}

// One box that finds anything (press / or Ctrl+K on a keyboard)
function openSearch() {
  openSheet("🔎 Search", `
    <input class="field search-field" type="search" placeholder="Reminders, plans, notes…" aria-label="Search" enterkeyhint="search" autocomplete="off">
    <div class="search-out"><p class="muted small">Type at least 2 letters.${matchMedia("(pointer: fine)").matches ? " Tip: press <kbd>/</kbd> anywhere to search." : ""}</p></div>`,
  (dlg, close) => {
    const input = $(".search-field", dlg), out = $(".search-out", dlg);
    let timer, seq = 0;
    const run = async () => {
      const q = input.value.trim(), my = ++seq;
      if (q.length < 2) { out.innerHTML = '<p class="muted small">Type at least 2 letters.</p>'; return; }
      let r;
      try { r = await api(`/api/search?q=${encodeURIComponent(q)}`); } catch (e) { fail(e); return; }
      if (my !== seq) return;
      const sec = (h, n, body) => (n ? `<div class="search-sec"><h3>${h} <span class="muted">${n}</span></h3>${body}</div>` : "");
      out.innerHTML = sec("Reminders", r.items.length, `<div class="list">${r.items.map((i) => itemRow(i, { compact: true })).join("")}</div>`)
        + sec("Plans", r.plans.length, r.plans.map((p) => `<button class="search-hit" type="button" data-plan="${p.id}"><span>🧭</span><span><b>${esc(p.title)}</b><span class="muted small">${p.done}/${p.total} steps done</span></span></button>`).join(""))
        + sec("Notes", r.facts.length, r.facts.map((f, n) => `<button class="search-hit ${f.sensitive ? "private" : ""}" type="button" data-fact="${n}"><span>${f.sensitive ? "🔒" : "🧠"}</span><span class="txt">${esc(f.text)}</span></button>`).join(""))
        + sec("Watchers", r.watchers.length, r.watchers.map((w) => `<button class="search-hit" type="button" data-go="watchers"><span>👀</span><span><b>${esc(w.title)}</b></span></button>`).join(""))
        || `<div class="empty small">Nothing matches “${esc(q)}”.<br><span class="muted">Try fewer words, or ask: <i>when is my ${esc(q)}?</i></span></div>`;
      bindItemRows(out, run);
      $$("[data-plan]", out).forEach((b) => b.addEventListener("click", () => { close(); openPlan(+b.dataset.plan); }));
      $$("[data-fact]", out).forEach((b) => b.addEventListener("click", () => openFact(r.facts[+b.dataset.fact])));
      $$("[data-go]", out).forEach((b) => b.addEventListener("click", () => { close(); go(b.dataset.go); }));
    };
    input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 160); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { clearTimeout(timer); run(); } });
  });
}
