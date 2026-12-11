/* =====================================================================
   NIBRAS — Portfolio runtime
   GSAP + ScrollTrigger · Lenis · Three.js (lazy) · WebAudio SFX
   ===================================================================== */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

const root = document.documentElement;
const P = window.PORTFOLIO || { projects: [], links: {}, roles: [] };
const PAGE = document.body.dataset.page;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const isTouchDevice = matchMedia("(hover: none) and (pointer: coarse)").matches;
const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";

if (hasGSAP) {
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add("gsap");
}

const ICON = {
  github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>',
  live: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>'
};

// Queue animations until the preloader has finished.
let isReady = false;
const readyQueue = [];
const whenReady = (fn) => (isReady ? fn() : readyQueue.push(fn));
const flushReady = () => { isReady = true; readyQueue.splice(0).forEach((f) => f()); };

const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad2 = (n) => String(n).padStart(2, "0");

/* =====================================================================
   SOUND — tiny synthesized UI sounds (off by default)
   ===================================================================== */
const Sound = (() => {
  let ctx = null;
  let on = localStorage.getItem("nibras-sfx") === "on";
  const ensure = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  };
  const tone = ({ f = 600, f2 = null, d = 0.06, type = "sine", g = 0.04, delay = 0 }) => {
    if (!on) return;
    const c = ensure();
    if (!c || c.state !== "running") return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const gn = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(g, t + 0.006);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(gn).connect(c.destination);
    o.start(t);
    o.stop(t + d + 0.03);
  };
  return {
    get on() { return on; },
    set(v) {
      on = v;
      localStorage.setItem("nibras-sfx", v ? "on" : "off");
      if (v) {
        ensure();
        setTimeout(() => [523, 659, 784, 1046].forEach((f, i) => tone({ f, d: 0.14, g: 0.045, delay: i * 0.065, type: "triangle" })), 30);
      }
    },
    hover: () => tone({ f: 1500, d: 0.03, g: 0.014 }),
    click: () => tone({ f: 640, f2: 260, d: 0.09, g: 0.05, type: "triangle" }),
    key: () => tone({ f: 1700 + Math.random() * 500, d: 0.016, g: 0.01, type: "square" }),
    ok: () => tone({ f: 880, f2: 1320, d: 0.12, g: 0.04, type: "triangle" }),
    err: () => tone({ f: 220, f2: 110, d: 0.2, g: 0.04, type: "sawtooth" })
  };
})();

function initSound() {
  const btn = $("#sound-btn");
  const sync = () => {
    if (!btn) return;
    btn.setAttribute("aria-pressed", String(Sound.on));
    $(".sound-text", btn).textContent = Sound.on ? "SFX ON" : "SFX OFF";
  };
  btn?.addEventListener("click", () => { Sound.set(!Sound.on); sync(); toast(Sound.on ? "Sound effects on" : "Sound effects off"); });
  sync();
  window.__syncSound = sync;

  let last = null;
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest("a, button, [data-sfx], .pill, .tool-items span");
    if (el && el !== last) Sound.hover();
    last = el;
  });
  document.addEventListener("click", (e) => { if (e.target.closest("a, button") && !e.target.closest("#sound-btn")) Sound.click(); });
}

/* =====================================================================
   DATA → DOM
   ===================================================================== */
function applyLinks() {
  $$(".js-email").forEach((a) => {
    const subject = a.href.includes("?") ? a.href.slice(a.href.indexOf("?")) : "";
    a.href = `mailto:${P.email}${subject}`;
    if (a.textContent.includes("@")) a.textContent = P.email;
  });
  $$(".js-email-text").forEach((s) => (s.textContent = P.email));
  $$(".js-github").forEach((a) => (a.href = P.links.github));
  $$(".js-linkedin").forEach((a) => (a.href = P.links.linkedin));
  $$(".js-resume").forEach((a) => (a.href = P.resume));
  const roles = $("#role-list");
  if (roles) roles.innerHTML = (P.roles || []).map((r) => `<li>${esc(r)}</li>`).join("");
  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();
}

function visualHTML(type) {
  switch (type) {
    case "ai":
      return `<div class="pv-stage v-ai"><div class="orbit o1"><span class="chip"><b>RAG</b></span><span class="chip"><b>TOOLS</b></span></div><div class="orbit o2"><span class="chip"><b>RBAC</b></span><span class="chip"><b>AUDIT</b></span></div><div class="core">AI</div></div>`;
    case "api":
      return `<div class="pv-stage v-api"><div class="api-win"><div class="api-head"><b>GET</b> /api/v1/resource/{id}</div><div class="api-line" style="width:76%"></div><div class="api-line" style="width:92%"></div><div class="api-line" style="width:54%"></div><div class="api-alert"><i></i><span>Authorization check</span></div><div class="api-line" style="width:66%"></div><div class="api-line" style="width:84%"></div><div class="scan"></div></div></div>`;
    case "pipeline":
      return `<div class="pv-stage"><div class="pipe"><b class="stage">GIT</b><i class="wire"></i><b class="stage">SAST</b><i class="wire"></i><b class="stage">SCA</b><i class="wire"></i><b class="stage">DAST</b><i class="wire"></i><b class="stage">SHIP</b><em class="packet"></em><div class="pipe-label">SECURITY GATES · EVERY COMMIT</div></div></div>`;
    case "flow":
      return `<div class="pv-stage"><div class="flow"><b class="node">Problem</b><i class="link"></i><b class="node">Prototype</b><i class="link"></i><b class="node">Integrate</b><i class="link"></i><b class="node">Deploy</b></div></div>`;
    default:
      return "";
  }
}

const caseUrl = (p) => `case-study.html?p=${encodeURIComponent(p.slug)}`;

function projectLinks(p) {
  const out = [];
  if (p.links.caseStudy && p.caseStudy) out.push(`<a class="link-arrow primary" href="${caseUrl(p)}">View case study <span class="arrow">↗</span></a>`);
  if (p.links.live) out.push(`<a class="link-arrow" href="${esc(p.links.live)}" target="_blank" rel="noreferrer">Live demo <span class="arrow">↗</span></a>`);
  if (p.links.github) out.push(`<a class="link-arrow" href="${esc(p.links.github)}" target="_blank" rel="noreferrer">${ICON.github} GitHub <span class="arrow">↗</span></a>`);
  return out.join("");
}

function renderHome() {
  const track = $("#work-track");
  const end = $(".work-end", track);
  const featured = P.projects.filter((p) => p.featured);
  featured.forEach((p, i) => {
    const n = pad2(i + 1);
    const primary = p.caseStudy ? caseUrl(p) : p.links.live || p.links.github;
    const ext = !p.caseStudy;
    const el = document.createElement("article");
    el.className = "project";
    el.innerHTML = `
      <a class="project-visual" href="${esc(primary)}" ${ext ? 'target="_blank" rel="noreferrer"' : ""} data-cursor="${p.caseStudy ? "Case study" : "Open"}" aria-label="${esc(p.title)} — ${p.caseStudy ? "view case study" : "open project"}">
        <div class="pv-inner">${visualHTML(p.visual)}</div>
        <span class="pv-num">${n}</span>
        <span class="pv-badge">● COMPLETED</span>
      </a>
      <div class="project-body">
        <div class="project-meta"><span>${n}</span><span>${esc(p.category)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.summary)}</p>
        <div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
        <div class="project-links">${projectLinks(p)}</div>
      </div>`;
    track.insertBefore(el, end);
  });
  const hint = $(".work-hint span:last-child");
  if (hint) hint.textContent = `${pad2(featured.length)} projects`;

  const list = $("#mini-list");
  const minis = P.projects.filter((p) => !p.featured);
  if (list) {
    list.innerHTML = minis.map((p, i) => {
      const btns = [];
      if (p.caseStudy) btns.push(`<a class="icon-btn" href="${caseUrl(p)}" aria-label="Case study">${ICON.doc}<span class="tip">Case study</span></a>`);
      if (p.links.live) btns.push(`<a class="icon-btn" href="${esc(p.links.live)}" target="_blank" rel="noreferrer" aria-label="${esc(p.title)} live demo">${ICON.live}<span class="tip">Live demo</span></a>`);
      if (p.links.github) btns.push(`<a class="icon-btn" href="${esc(p.links.github)}" target="_blank" rel="noreferrer" aria-label="${esc(p.title)} on GitHub">${ICON.github}<span class="tip">GitHub</span></a>`);
      return `<div class="mini-row" data-reveal>
        <span class="mini-idx mono">${pad2(featured.length + i + 1)}</span>
        <div><span class="mini-label">${esc(p.category)} · Completed</span><h3>${esc(p.title)}</h3></div>
        <div><p>${esc(p.summary)}</p><div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join("")}</div></div>
        <div class="mini-links">${btns.join("")}</div>
      </div>`;
    }).join("");
  }
}

function renderCase() {
  const main = $("#case-root");
  const slug = new URLSearchParams(location.search).get("p");
  const list = P.projects.filter((p) => p.caseStudy);
  const idx = list.findIndex((p) => p.slug === slug);

  if (idx < 0) {
    main.innerHTML = `<section class="cs-missing"><div>
      <p class="kicker mono" style="justify-content:center"><span>404</span><em>Case study not found</em></p>
      <h1 class="section-title">This case study doesn't exist <span class="c-cyan">(yet).</span></h1>
      <div class="contact-actions"><a class="btn btn-primary" href="index.html#work" data-magnetic><span class="roll" data-text="Back to all work"><span>Back to all work</span></span><span class="arrow">↗</span></a></div>
    </div></section>`;
    return;
  }

  const p = list[idx];
  const c = p.caseStudy;
  const next = list[(idx + 1) % list.length];
  document.title = `${p.title} — Case Study · Nibras`;
  const desc = $('meta[name="description"]');
  if (desc) desc.setAttribute("content", c.overview);
  const cmd = $("#pl-mini-cmd");
  if (cmd) cmd.textContent = `open case-study --id=${p.slug}`;

  const ctas = [];
  if (p.links.live) ctas.push(`<a class="btn btn-primary" href="${esc(p.links.live)}" target="_blank" rel="noreferrer" data-magnetic><span class="roll" data-text="Live demo"><span>Live demo</span></span><span class="arrow">↗</span></a>`);
  if (p.links.github) ctas.push(`<a class="btn ${p.links.live ? "btn-ghost" : "btn-primary"}" href="${esc(p.links.github)}" target="_blank" rel="noreferrer" data-magnetic><span class="roll" data-text="View on GitHub"><span>View on GitHub</span></span><span class="arrow">↗</span></a>`);

  const stackShort = c.stack.slice(0, 3).join(" · ") + (c.stack.length > 3 ? ` +${c.stack.length - 3}` : "");
  const block = (n, title, inner) => `
    <div class="cs-block">
      <div class="cs-label"><span class="mono">${n}</span><h2>${title}</h2></div>
      <div>${inner}</div>
    </div>`;

  main.innerHTML = `
    <section class="cs-hero"><div class="wrap">
      <a href="index.html#work" class="cs-back"><span>←</span> All work</a>
      <div class="cs-cat"><span>Case study ${pad2(idx + 1)}</span><span class="c-dim">/</span><span>${esc(p.category)}</span><span class="status"><span class="status-dot"></span>Completed</span></div>
      <h1 class="cs-title" data-split-words>${esc(p.title)}</h1>
      <p class="cs-overview" data-reveal>${esc(c.overview)}</p>
      <div class="cs-meta" data-reveal>
        <div><span class="c-dim">Year</span><strong>${esc(c.year)}</strong></div>
        <div><span class="c-dim">Role</span><strong>${esc(c.role)}</strong></div>
        <div><span class="c-dim">Duration</span><strong>${esc(c.duration)}</strong></div>
        <div><span class="c-dim">Stack</span><strong>${esc(stackShort)}</strong></div>
      </div>
      <div class="cs-ctas" data-reveal>${ctas.join("")}</div>
    </div></section>

    <div class="cs-banner" data-reveal><div class="pv-inner"><div class="pv-stage-scale">${visualHTML(p.visual)}</div></div></div>

    <section class="section" style="padding-top:clamp(40px,6vw,80px)"><div class="wrap">
      ${block("01", "The problem", `<p class="cs-text" data-reveal>${esc(c.problem)}</p>`)}
      ${block("02", "The solution", `<p class="cs-text" data-reveal>${esc(c.solution)}</p>`)}
      ${block("03", "Architecture", `<div class="arch" data-reveal>${c.architecture.map((a, i) => `${i ? '<span class="arch-wire"></span>' : ""}<div class="arch-node"><small>${pad2(i + 1)}</small>${esc(a)}</div>`).join("")}</div>`)}
      ${block("04", "Key features", `<div class="feat-grid">${c.features.map((f, i) => `<div class="feat spotlight" data-reveal><span class="mono">${pad2(i + 1)}</span><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>`).join("")}</div>`)}
      ${block("05", "What could break<br/><span class='c-mint'>&amp; how I secured it</span>", `<div class="threats"><div class="threat-head"><span class="c-red">Threat</span><span class="c-mint">Mitigation</span></div>${c.threats.map((t) => `<div class="threat" data-reveal><div class="t-break">${esc(t.threat)}</div><div class="t-secure">${esc(t.mitigation)}</div></div>`).join("")}</div>`)}
      ${block("06", "Results", `<div class="results">${c.results.map((r) => `<div class="result" data-reveal><strong><span data-count="${r.value}">0</span>${esc(r.suffix)}</strong><span>${esc(r.label)}</span></div>`).join("")}</div>`)}
      ${block("07", "Stack", `<div class="pills" style="margin-top:0" data-reveal>${c.stack.map((s) => `<span class="pill">${esc(s)}</span>`).join("")}</div>`)}
      ${block("08", "What I learned", `<ol class="learn-list">${c.learnings.map((l, i) => `<li data-reveal><span class="mono">${pad2(i + 1)}</span><span>${esc(l)}</span></li>`).join("")}</ol>`)}
    </div></section>

    <a class="cs-next" href="${caseUrl(next)}" data-cursor="Next">
      <small>Next case study · ${esc(next.category)}</small>
      <h2>${esc(next.title)} <span class="arrow">→</span></h2>
    </a>

    <section class="cs-cta">
      <p class="kicker mono" style="justify-content:center"><span>✦</span><em>Hiring?</em></p>
      <h2>Need an engineer who can build it<br/><span class="c-mint">and secure it?</span></h2>
      <p>I'm open to full-time roles as a ${(P.roles || []).map(esc).join(", ").replace(/, ([^,]*)$/, " or $1")}.</p>
      <div class="contact-actions">
        <a class="btn btn-primary btn-xl" href="mailto:${P.email}?subject=Full-time%20opportunity" data-magnetic="0.25"><span class="roll" data-text="Start a conversation"><span>Start a conversation</span></span><span class="arrow">↗</span></a>
        <button class="email-copy mono" id="copy-email" type="button" data-cursor="Copy"><span>${esc(P.email)}</span><span class="copy-tag">copy</span></button>
      </div>
    </section>`;
}

/* =====================================================================
   TEXT SPLITTING
   ===================================================================== */
function splitChars(el) {
  if (el.dataset.splitDone) return $$(".char", el);
  const text = el.textContent;
  el.textContent = "";
  text.split(/(\s+)/).forEach((w) => {
    if (!w) return;
    if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(" ")); return; }
    const ws = document.createElement("span");
    ws.className = "word";
    ws.setAttribute("aria-hidden", "true");
    for (const ch of w) {
      const s = document.createElement("span");
      s.className = "char";
      s.textContent = ch;
      ws.appendChild(s);
    }
    el.appendChild(ws);
  });
  el.dataset.splitDone = "1";
  if (el.hasAttribute("data-grad")) {
    const chars = $$(".char", el);
    const a = [0x44, 0xb8, 0xff], b = [0x55, 0xf2, 0xa2];
    chars.forEach((c, i) => {
      const t = chars.length > 1 ? i / (chars.length - 1) : 0;
      c.style.color = `rgb(${a.map((v, k) => Math.round(lerp(v, b[k], t))).join(",")})`;
    });
  }
  return $$(".char", el);
}

function splitWords(el, masked = false) {
  if (el.dataset.splitDone) return $$(masked ? ".wi" : ".word", el);
  const text = el.textContent;
  el.textContent = "";
  text.split(/(\s+)/).forEach((w) => {
    if (!w) return;
    if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(" ")); return; }
    if (masked) {
      const m = document.createElement("span");
      m.className = "wmask";
      const i = document.createElement("span");
      i.className = "wi";
      i.textContent = w;
      m.appendChild(i);
      el.appendChild(m);
    } else {
      const s = document.createElement("span");
      s.className = "word";
      s.textContent = w;
      el.appendChild(s);
    }
  });
  el.dataset.splitDone = "1";
  return $$(masked ? ".wi" : ".word", el);
}

/* =====================================================================
   SCRAMBLE
   ===================================================================== */
const GLYPHS = "!<>-_\\/[]{}=+*^?#01";
function scramble(el, duration = 0.7) {
  if (!el) return;
  const final = el.dataset.final || (el.dataset.final = el.textContent);
  if (reduceMotion) { el.textContent = final; return; }
  cancelAnimationFrame(el._scr);
  const start = performance.now();
  const total = duration * 1000;
  const step = (now) => {
    const p = Math.min((now - start) / total, 1);
    const reveal = Math.floor(p * final.length);
    let out = "";
    for (let i = 0; i < final.length; i++) {
      const ch = final[i];
      out += i < reveal || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (p < 1) el._scr = requestAnimationFrame(step);
  };
  el._scr = requestAnimationFrame(step);
}

function initScramble() {
  $$("[data-scramble]").forEach((el) => {
    const host = el.closest("[data-scramble-host]") || el;
    host.addEventListener("pointerenter", () => scramble(el, 0.55));
  });
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      scramble(e.target, 0.9);
      io.unobserve(e.target);
    });
  }, { threshold: 0.6 });
  $$(".kicker .kl").forEach((k) => io.observe(k));
}

/* =====================================================================
   UTILITIES: toast, clock, copy, navigate
   ===================================================================== */
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

function initClock() {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: P.timezone || "Asia/Dubai", hour: "2-digit", minute: "2-digit", hour12: false });
  const tick = () => { const s = fmt.format(new Date()); $$(".js-clock").forEach((el) => (el.textContent = s)); };
  tick();
  setInterval(tick, 15000);
}

function initCopy() {
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("#copy-email");
    if (!btn) return;
    try {
      await navigator.clipboard.writeText(P.email);
      btn.classList.add("copied");
      const tag = $(".copy-tag", btn);
      if (tag) tag.textContent = "copied";
      Sound.ok();
      toast("Email copied to clipboard");
      setTimeout(() => { btn.classList.remove("copied"); if (tag) tag.textContent = "copy"; }, 2200);
    } catch {
      location.href = `mailto:${P.email}`;
    }
  });
}

function navigate(url) {
  if (reduceMotion) { location.href = url; return; }
  const c = document.createElement("div");
  c.className = "page-curtain";
  c.innerHTML = '<span class="mono"><span class="c-cyan">nibras@uae</span><span class="c-dim">:~$</span> loading…</span>';
  document.body.appendChild(c);
  requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add("in")));
  setTimeout(() => (location.href = url), 620);
}
window.addEventListener("pageshow", (e) => { if (e.persisted) $$(".page-curtain").forEach((c) => c.remove()); });

/* =====================================================================
   LENIS + SCROLL HELPERS
   ===================================================================== */
let lenis = null;
function initLenis() {
  if (reduceMotion || isTouchDevice || typeof window.Lenis === "undefined") return;
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
  if (hasGSAP) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  lenis.stop();
}

function scrollToTarget(target, immediate = false) {
  const el = typeof target === "string" ? (target === "#" || target === "#top" ? 0 : $(target)) : target;
  if (el === null || el === undefined) return;
  if (lenis) lenis.scrollTo(el, { duration: immediate ? 0 : 1.6, immediate, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else if (el === 0) window.scrollTo({ top: 0, behavior: immediate ? "auto" : "smooth" });
  else el.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
}

function initLinks() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (a.target === "_blank" || a.hasAttribute("download")) return;
    const href = a.getAttribute("href");
    if (href.startsWith("mailto:") || href.startsWith("tel:")) return;
    let url;
    try { url = new URL(a.href, location.href); } catch { return; }
    if (url.protocol !== location.protocol || url.host !== location.host) return;
    const samePage = url.pathname === location.pathname && url.search === location.search;
    if (samePage) {
      if (url.hash) { e.preventDefault(); closeMenu(); scrollToTarget(url.hash); history.replaceState(null, "", url.hash); }
      return;
    }
    e.preventDefault();
    closeMenu();
    navigate(a.href);
  });
  $("#to-top")?.addEventListener("click", () => scrollToTarget(0));
}

/* =====================================================================
   MENU
   ===================================================================== */
let menuOpen = false;
function openMenu() {
  const menu = $("#menu");
  if (!menu) return;
  menuOpen = true;
  root.classList.add("menu-open");
  menu.removeAttribute("inert");
  menu.setAttribute("aria-hidden", "false");
  $("#menu-btn")?.setAttribute("aria-expanded", "true");
  lenis?.stop();
  if (hasGSAP) gsap.fromTo(".menu-link", { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.06, ease: "expo.out", delay: 0.25 });
}
function closeMenu() {
  if (!menuOpen) return;
  const menu = $("#menu");
  menuOpen = false;
  root.classList.remove("menu-open");
  menu.setAttribute("inert", "");
  menu.setAttribute("aria-hidden", "true");
  $("#menu-btn")?.setAttribute("aria-expanded", "false");
  lenis?.start();
}
function initMenu() {
  $("#menu-btn")?.addEventListener("click", () => (menuOpen ? closeMenu() : openMenu()));
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
}

/* =====================================================================
   CURSOR · MAGNETIC · TILT · SPOTLIGHT
   ===================================================================== */
function initCursor() {
  if (!finePointer || !hasGSAP || reduceMotion) return;
  root.classList.add("has-cursor");
  const dot = $(".cursor-dot"), ring = $(".cursor-ring"), label = $(".cursor-label");
  const dx = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power3" });
  const dy = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power3" });
  const rx = gsap.quickTo(ring, "x", { duration: 0.5, ease: "power3" });
  const ry = gsap.quickTo(ring, "y", { duration: 0.5, ease: "power3" });
  addEventListener("pointermove", (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
  document.addEventListener("pointerover", (e) => {
    const lab = e.target.closest("[data-cursor]");
    const txt = e.target.closest("input, textarea");
    const hov = e.target.closest("a, button, .pill, .tool-items span, .hs-grid div");
    ring.classList.toggle("is-label", !!lab);
    label.textContent = lab ? lab.dataset.cursor : "";
    ring.classList.toggle("is-text", !!txt && !lab);
    ring.classList.toggle("is-hover", !!hov && !lab && !txt);
    gsap.to(dot, { opacity: lab ? 0 : 1, duration: 0.2 });
  });
  addEventListener("pointerdown", () => gsap.to(ring, { scale: 0.75, duration: 0.2 }));
  addEventListener("pointerup", () => gsap.to(ring, { scale: 1, duration: 0.6, ease: "elastic.out(1, .4)" }));
  document.documentElement.addEventListener("pointerleave", () => gsap.to([dot, ring], { opacity: 0, duration: 0.3 }));
  document.documentElement.addEventListener("pointerenter", () => gsap.to([dot, ring], { opacity: 1, duration: 0.3 }));
}

function initMagnetic() {
  if (!finePointer || !hasGSAP || reduceMotion) return;
  $$("[data-magnetic]").forEach((el) => {
    const s = parseFloat(el.dataset.magnetic) || 0.35;
    const xTo = gsap.quickTo(el, "x", { duration: 0.8, ease: "elastic.out(1, .35)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.8, ease: "elastic.out(1, .35)" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * s);
      yTo((e.clientY - (r.top + r.height / 2)) * s);
    });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });
}

function initSpotlight() {
  // Spotlight radial glow — only for pointer (not touch) to avoid scroll jank
  if (!isTouchDevice) {
    document.addEventListener("pointermove", (e) => {
      const el = e.target.closest?.(".spotlight");
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  if (!finePointer || !hasGSAP || reduceMotion) return;
  $$(".tilt").forEach((el) => {
    gsap.set(el, { transformPerspective: 1000 });
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.7, ease: "power3" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.7, ease: "power3" });
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 9);
      rx((0.5 - (e.clientY - r.top) / r.height) * 9);
    });
    el.addEventListener("pointerleave", () => { rx(0); ry(0); });
  });

  // project visuals: parallax the inner stage with the pointer — desktop only
  if (!isTouchDevice) {
    $$(".project-visual, .cs-banner").forEach((v) => {
      const stage = $(".pv-stage", v);
      if (!stage) return;
      const xTo = gsap.quickTo(stage, "x", { duration: 0.9, ease: "power3" });
      const yTo = gsap.quickTo(stage, "y", { duration: 0.9, ease: "power3" });
      v.addEventListener("pointermove", (e) => {
        const r = v.getBoundingClientRect();
        xTo(((e.clientX - r.left) / r.width - 0.5) * 36);
        yTo(((e.clientY - r.top) / r.height - 0.5) * 36);
      });
      v.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }
}

/* =====================================================================
   NAV
   ===================================================================== */
function initNav() {
  const nav = $("#nav");
  const bar = $("#scroll-progress");
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    nav?.classList.toggle("is-scrolled", y > 30);
    if (!menuOpen) nav?.classList.toggle("is-hidden", y > lastY + 2 && y > 400);
    if (y < lastY - 2) nav?.classList.remove("is-hidden");
    lastY = y;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (PAGE !== "home") return;
  const links = $$(".nav-links .nav-link");
  const ids = ["about", "work", "approach", "security", "contact"];
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${en.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ids.forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

/* =====================================================================
   PRELOADER
   ===================================================================== */
function runPreloader() {
  return new Promise((resolve) => {
    const pre = $("#preloader");
    const done = () => { root.classList.remove("is-loading"); pre?.remove(); resolve(); };
    if (!pre || !hasGSAP || reduceMotion) { done(); return; }

    const bar = $("#pl-bar");

    // Case-study page: quick curtain
    if (pre.classList.contains("preloader-mini")) {
      gsap.timeline()
        .to(bar, { scaleX: 1, duration: 0.7, ease: "power2.inOut" })
        .to(pre, { clipPath: "inset(0 0 100% 0)", duration: 0.85, ease: "expo.inOut" })
        .call(() => { root.classList.remove("is-loading"); resolve(); }, null, "-=0.5")
        .call(() => pre.remove());
      return;
    }

    const repeat = sessionStorage.getItem("nibras-visited") === "1";
    sessionStorage.setItem("nibras-visited", "1");
    const box = $("#pl-lines"), num = $("#pl-num");
    const lines = [
      ["cmd", "run portfolio --mode=production --region=uae"],
      ["ok", "Loading engineering profile..."],
      ["ok", "Resolving software + AI capabilities..."],
      ["plain", "Security controls: <span class='ok'>enabled</span>"],
      ["plain", "Runtime ready."]
    ];
    const total = repeat ? 0.9 : (isTouchDevice ? 1.4 : 2.1);
    const counter = { v: 0 };
    const tl = gsap.timeline();
    tl.to(counter, {
      v: 100, duration: total, ease: "power2.inOut",
      onUpdate() { num.textContent = Math.round(counter.v); bar.style.transform = `scaleX(${counter.v / 100})`; }
    });
    lines.forEach(([type, text], i) => {
      tl.call(() => {
        const d = document.createElement("div");
        d.innerHTML = type === "cmd"
          ? `<span class="c-cyan">nibras@uae</span><span class="c-dim">:~$</span> ${text}`
          : `<span class="c-dim">›</span> ${text}${type === "ok" ? " <span class='ok'>OK</span>" : ""}`;
        box.appendChild(d);
        gsap.from(d, { opacity: 0, x: -12, duration: 0.35, ease: "power2.out" });
        Sound.key();
      }, null, (i / lines.length) * total * 0.92);
    });
    tl.to(pre, { clipPath: "inset(0 0 100% 0)", duration: 1.05, ease: "expo.inOut" }, "+=0.15");
    tl.call(() => { root.classList.remove("is-loading"); resolve(); }, null, "-=0.6");
    tl.call(() => pre.remove());
  });
}

/* =====================================================================
   HERO
   ===================================================================== */
function buildHeroIntro() {
  const heroChars = $$(".hero-title [data-split]").flatMap((el) => splitChars(el));
  if (!hasGSAP || reduceMotion) {
    $("#hero-command").textContent = "run portfolio --mode=production --region=uae";
    return null;
  }
  const tl = gsap.timeline({ paused: true });
  tl.from(heroChars, { yPercent: 115, rotate: 8, duration: 1.2, ease: "expo.out", stagger: 0.028 })
    .from(".nav", { yPercent: -120, duration: 1, ease: "expo.out" }, 0.2)
    .from(".hero-top > *", { y: 14, opacity: 0, duration: 0.7, stagger: 0.1, ease: "power3.out" }, 0.3)
    .call(() => typeInto($("#hero-command"), "run portfolio --mode=production --region=uae", 24), null, 0.45)
    .call(() => scramble($("#hero-roles"), 1.3), null, 0.6)
    .from(".hero-lead", { y: 24, opacity: 0, duration: 0.9, ease: "power3.out" }, 0.7)
    .from(".hero-ctas > *", { y: 24, opacity: 0, duration: 0.8, stagger: 0.08, ease: "power3.out" }, 0.8)
    .from(".hero-status", { y: 40, opacity: 0, duration: 1, ease: "power3.out" }, 0.85)
    .from(".hero-scroll", { opacity: 0, duration: 0.8 }, 1.2);

  // micro: each letter springs when hovered — desktop only (touch triggers awkwardly)
  if (!isTouchDevice) {
    heroChars.forEach((c) => c.addEventListener("pointerenter", () => {
      if (gsap.isTweening(c)) return;
      gsap.timeline().to(c, { yPercent: -16, duration: 0.22, ease: "power2.out" }).to(c, { yPercent: 0, duration: 0.8, ease: "elastic.out(1, .3)" });
    }));
  }
  return tl;
}

async function typeInto(el, text, speed = 22) {
  if (!el) return;
  el.textContent = "";
  for (const ch of text) { el.textContent += ch; if (ch !== " ") Sound.key(); await sleep(speed); }
}

/* =====================================================================
   MARQUEE (scroll-velocity reactive)
   ===================================================================== */
function initMarquee() {
  const marqueeEl = $(".marquee");
  const rows = $$(".marquee-row").map((row) => {
    const inner = $(".marquee-inner", row);
    for (let i = 0; i < 2; i++) { const c = inner.cloneNode(true); c.setAttribute("aria-hidden", "true"); row.appendChild(c); }
    return { row, inner, dir: +row.dataset.dir || 1, x: 0, w: inner.offsetWidth };
  });
  if (!rows.length) return;
  addEventListener("resize", () => rows.forEach((r) => (r.w = r.inner.offsetWidth)));
  if (reduceMotion) return;

  let vel = 0, lastY = scrollY, scrollDir = 1, hover = false, visible = true;
  marqueeEl.addEventListener("pointerenter", () => (hover = true));
  marqueeEl.addEventListener("pointerleave", () => (hover = false));

  // Pause when off-screen to save mobile GPU
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    io.observe(marqueeEl);
  }

  const tick = () => {
    if (visible) {
      const y = scrollY;
      const dy = y - lastY;
      lastY = y;
      if (Math.abs(dy) > 0.5) scrollDir = dy > 0 ? 1 : -1;
      vel = lerp(vel, Math.abs(dy), 0.1);
      const speed = (hover ? 0.25 : 1) * (0.6 + vel * 0.35);
      rows.forEach((r) => {
        r.x -= speed * r.dir * scrollDir;
        if (r.x <= -r.w) r.x += r.w;
        if (r.x > 0) r.x -= r.w;
        const skew = isTouchDevice ? 0 : clamp(dy * -0.25, -8, 8);
        r.row.style.transform = `translate3d(${r.x}px,0,0)${skew ? ` skewX(${skew * r.dir * 0.4}deg)` : ""}`;
      });
    } else {
      lastY = scrollY;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* =====================================================================
   SCROLL ANIMATIONS — home
   ===================================================================== */
function initWork() {
  if (!hasGSAP) return;
  const mm = gsap.matchMedia();
  mm.add("(min-width: 1024px)", () => {
    const track = $("#work-track");
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: ".work-pin", start: "top top", end: () => `+=${dist()}`,
        pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (s) => { const b = $("#work-progress"); if (b) b.style.transform = `scaleX(${s.progress})`; }
      }
    });
    $$(".project", track).forEach((p) => {
      gsap.from($$(".project-body > *", p), {
        x: 90, opacity: 0, stagger: 0.06, duration: 1, ease: "expo.out",
        scrollTrigger: { trigger: p, containerAnimation: tween, start: "left 80%", toggleActions: "play none none reverse" }
      });
      gsap.fromTo($(".pv-inner", p), { xPercent: -6 }, {
        xPercent: 6, ease: "none",
        scrollTrigger: { trigger: p, containerAnimation: tween, start: "left right", end: "right left", scrub: true }
      });
    });
    return () => gsap.set(track, { clearProps: "transform" });
  });
  mm.add("(max-width: 1023px)", () => {
    $$(".project").forEach((p) => gsap.from(p, {
      y: isTouchDevice ? 40 : 70,
      opacity: 0,
      duration: isTouchDevice ? 0.7 : 1.1,
      ease: "expo.out",
      scrollTrigger: { trigger: p, start: "top 92%" }
    }));
  });
}

function initHomeScroll() {
  if (!hasGSAP || reduceMotion) return;

  // hero parallax-out
  const heroST = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
  gsap.to(".hero-title .line:nth-child(1) .line-inner", { xPercent: -7, scrollTrigger: heroST });
  gsap.to(".hero-title .line:nth-child(2) .line-inner", { xPercent: 5, scrollTrigger: heroST });
  gsap.to(".hero-title .line:nth-child(3) .line-inner", { xPercent: -3, scrollTrigger: heroST });
  gsap.to(".hero-bottom, .hero-top", { y: -80, opacity: 0, ease: "none", scrollTrigger: { ...heroST, end: "70% top" } });

  // statement word scrub
  const st = $(".statement");
  if (st) {
    const words = splitWords(st);
    gsap.fromTo(words, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: st, start: "top 80%", end: "bottom 40%", scrub: true } });
  }

  // code card: light up lines, then print the joined output
  const lines = $$(".code-line");
  if (lines.length) {
    ScrollTrigger.create({
      trigger: ".code-card", start: "top 75%", once: true,
      onEnter: () => {
        lines.forEach((l, i) => setTimeout(() => { l.classList.add("on"); Sound.key(); }, i * 110));
        setTimeout(() => typeInto($("#code-output"), "understand → architect → build → integrate → deploy → test → secure → improve", 16), lines.length * 110 + 250);
      }
    });
  }

  // approach steps
  gsap.to(".steps-line span", { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".steps", start: "top 60%", end: "bottom 60%", scrub: true } });
  $$(".step").forEach((s) => ScrollTrigger.create({
    trigger: s, start: "top 62%",
    onEnter: () => { s.classList.add("is-active"); Sound.hover(); },
    onLeaveBack: () => s.classList.remove("is-active")
  }));

  // security title glitch once in view
  const g = $(".glitch");
  if (g) ScrollTrigger.create({ trigger: g, start: "top 75%", once: true, onEnter: () => { g.classList.add("is-glitching"); setTimeout(() => g.classList.remove("is-glitching"), 650); } });

  // contact title
  const cChars = $$(".contact-title [data-split]").flatMap((el) => splitChars(el));
  gsap.from(cChars, { yPercent: 115, rotate: 6, duration: 1.2, ease: "expo.out", stagger: 0.022, scrollTrigger: { trigger: ".contact-title", start: "top 80%" } });
  gsap.from(".role-list li", { y: 20, opacity: 0, stagger: 0.07, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: ".role-list", start: "top 90%" } });
}

function initSharedScroll() {
  // footer wordmark (always split so hover works)
  $$(".footer-word[data-split]").forEach((el) => splitChars(el));
  if (!hasGSAP || reduceMotion) return;

  // masked word reveals for titles
  $$("[data-split-words]").forEach((el) => {
    const words = splitWords(el, true);
    gsap.set(words, { yPercent: 110 });
    ScrollTrigger.create({
      trigger: el, start: "top 85%", once: true,
      onEnter: () => whenReady(() => gsap.to(words, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.06 }))
    });
  });

  // generic reveals — snappier on mobile
  const items = $$("[data-reveal]");
  const revealY = isTouchDevice ? 30 : 50;
  const revealDur = isTouchDevice ? 0.75 : 1.1;
  gsap.set(items, { y: revealY, opacity: 0 });
  ScrollTrigger.batch(items, {
    start: isTouchDevice ? "top 95%" : "top 90%", once: true,
    onEnter: (b) => whenReady(() => gsap.to(b, { y: 0, opacity: 1, duration: revealDur, ease: "expo.out", stagger: 0.09, overwrite: "auto" }))
  });

  // footer
  const fChars = $$(".footer-word .char");
  if (fChars.length) {
    gsap.from(fChars, { yPercent: 95, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.05, scrollTrigger: { trigger: ".footer", start: "top 92%" } });
    if (!isTouchDevice) {
      fChars.forEach((c) => c.addEventListener("pointerenter", () => {
        if (gsap.isTweening(c)) return;
        gsap.timeline().to(c, { yPercent: -10, duration: 0.22, ease: "power2.out" }).to(c, { yPercent: 0, duration: 0.7, ease: "elastic.out(1, .35)" });
      }));
    }
  }
}

/* =====================================================================
   CASE STUDY — scroll
   ===================================================================== */
function initCaseScroll() {
  // architecture: sequential "packet" highlight
  const nodes = $$(".arch-node");
  if (nodes.length && !reduceMotion) {
    let i = 0;
    setInterval(() => { nodes.forEach((n, k) => n.classList.toggle("is-on", k === i)); i = (i + 1) % nodes.length; }, 900);
  }
  // count-up results
  const counters = $$("[data-count]");
  const count = (el) => {
    const end = +el.dataset.count;
    if (!hasGSAP || reduceMotion) { el.textContent = end; return; }
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.8, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v)) });
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { count(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  } else counters.forEach(count);

  if (!hasGSAP || reduceMotion) return;
  const intro = gsap.timeline({ paused: true });
  intro.from(".cs-back, .cs-cat", { y: 20, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out" })
    .from(".nav", { yPercent: -120, duration: 1, ease: "expo.out" }, 0);
  gsap.to(".cs-banner .pv-inner", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".cs-banner", start: "top bottom", end: "bottom top", scrub: true } });
  const nextH = $(".cs-next h2");
  if (nextH) gsap.from(nextH, { y: 80, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".cs-next", start: "top 85%" } });
  return intro;
}

/* =====================================================================
   INTERACTIVE TERMINAL
   ===================================================================== */
function initTerminal() {
  const body = $("#term-body"), form = $("#term-form"), input = $("#term-input");
  if (!body || !form) return;
  const hist = [];
  let hi = 0;
  let queue = Promise.resolve();

  const print = (html, cls = "") => {
    const d = document.createElement("div");
    d.className = `t-line ${cls}`;
    d.innerHTML = html;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
  };
  const out = (lines, delay = 26) => {
    queue = queue.then(async () => {
      for (const l of lines) { print(l); Sound.key(); await sleep(delay); }
    });
    return queue;
  };

  const sections = { home: "#home", about: "#about", work: "#work", approach: "#approach", security: "#security", toolkit: ".toolkit", contact: "#contact" };
  const roleList = (P.roles || []).map((r) => `  <span class="t-ok">✓</span> ${esc(r)}`);

  const C = {
    help: () => [
      '<span class="t-dim">Available commands:</span>',
      ...[
        ["whoami", "who's behind this terminal"], ["about", "short bio"], ["projects", "list all projects"],
        ["open <n>", "open a project, e.g. open 1"], ["skills", "toolkit overview"], ["security", "security focus areas"],
        ["approach", "how I work"], ["hire", "roles I'm open to"], ["contact", "how to reach me"],
        ["scan", "run a portfolio scan"], ["ls · cd <section>", "navigate this page"], ["resume", "download résumé"],
        ["sound", "toggle sound effects"], ["clear", "clear the terminal"]
      ].map(([k, v]) => `  <span class="t-key">${esc(k)}</span><span class="t-dim">${esc(v)}</span>`)
    ],
    whoami: () => [`<span class="t-ok">${esc(P.name)}</span>`, "Full-Stack Software & AI Engineer · Forward Deployed Engineer", `<span class="t-dim">location:</span> ${esc(P.location)}`],
    about: () => [
      "I work across the complete lifecycle: understanding business requirements, designing architecture, building products, integrating AI and third-party systems, deploying infrastructure, and improving what happens after launch."
    ],
    projects: () => [
      ...P.projects.map((p, i) => `  <span class="t-ok">[${i + 1}]</span> ${esc(p.title)} <span class="t-dim">— ${esc(p.category)}${p.caseStudy ? " · case study" : ""}</span>`),
      '<span class="t-dim">tip:</span> type <span class="t-ok">open 1</span> to read a case study.'
    ],
    open: (a) => {
      const p = P.projects[parseInt(a[0], 10) - 1] || P.projects.find((x) => x.slug === a[0]);
      if (!p) return ['<span class="t-err">usage:</span> open &lt;project number&gt; — see <span class="t-ok">projects</span>'];
      if (p.caseStudy) { setTimeout(() => navigate(caseUrl(p)), 700); return [`<span class="t-ok">✓</span> Opening case study: ${esc(p.title)}…`]; }
      const url = p.links.live || p.links.github;
      window.open(url, "_blank", "noopener");
      return [`<span class="t-ok">✓</span> Opening ${esc(p.title)} in a new tab…`];
    },
    skills: () => $$(".tool-row").map((r) => `  <span class="t-key">${esc($("h3", r).textContent)}</span>${esc($$(".tool-items span", r).map((s) => s.textContent).join(" · "))}`),
    security: () => [
      '<span class="t-dim">focus:</span> Application Security · API Security · Secure SDLC · Threat Modeling · DevSecOps · Cloud Security · AI Security',
      ...$$(".sec-card").map((c) => `  <span class="t-ok">▸</span> ${esc(c.querySelector("h3").dataset.final || c.querySelector("h3").textContent)} <span class="t-dim">— ${esc(c.querySelector("p").textContent)}</span>`)
    ],
    approach: () => ['understand → architect → build → integrate → deploy → test → secure → improve'],
    hire: () => ['<span class="t-ok">Status:</span> open to full-time roles', ...roleList, `<span class="t-dim">→</span> <a href="mailto:${P.email}?subject=Full-time%20opportunity">${esc(P.email)}</a>`],
    contact: () => [
      `<span class="t-key">email</span><a href="mailto:${P.email}">${esc(P.email)}</a>`,
      `<span class="t-key">github</span><a href="${P.links.github}" target="_blank" rel="noreferrer">${esc(P.links.github.replace("https://", ""))}</a>`,
      `<span class="t-key">linkedin</span><a href="${P.links.linkedin}" target="_blank" rel="noreferrer">LinkedIn ↗</a>`
    ],
    email: () => { location.href = `mailto:${P.email}`; return ["<span class='t-ok'>✓</span> Opening your mail client…"]; },
    github: () => { window.open(P.links.github, "_blank", "noopener"); return ["<span class='t-ok'>✓</span> Opening GitHub…"]; },
    scan: () => {
      const cs = P.projects.filter((p) => p.caseStudy).length;
      const lines = [
        '<span class="t-dim">[*]</span> Scanning portfolio.runtime …',
        `<span class="t-dim">[*]</span> Projects found: <span class="t-ok">${P.projects.length}</span> <span class="t-dim">(all completed)</span>`,
        `<span class="t-dim">[*]</span> Case studies: <span class="t-ok">${cs}</span>`,
        `<span class="t-dim">[*]</span> Domains: <span class="t-ok">software · AI · security · deployment</span>`,
        `<span class="t-dim">[*]</span> Open roles matched: <span class="t-ok">${(P.roles || []).length}</span>`,
        '<span class="t-ok">[✓] Result:</span> candidate available for hire → type <span class="t-ok">hire</span>'
      ];
      out(lines, 320).then(() => Sound.ok());
      return null;
    },
    ls: () => [Object.keys(sections).map((s) => `<span class="t-ok">${s}/</span>`).join("  ")],
    cd: (a) => {
      const key = (a[0] || "").replace(/\/$/, "");
      if (!sections[key]) return [`<span class="t-err">cd: no such section:</span> ${esc(key)} — try <span class="t-ok">ls</span>`];
      setTimeout(() => scrollToTarget(sections[key]), 250);
      return [`<span class="t-dim">→ navigating to</span> ${esc(key)}/`];
    },
    resume: () => { const l = document.createElement("a"); l.href = P.resume; l.download = ""; document.body.appendChild(l); l.click(); l.remove(); return ["<span class='t-ok'>✓</span> Downloading résumé…"]; },
    sound: () => { Sound.set(!Sound.on); window.__syncSound?.(); return [`Sound effects: <span class="t-ok">${Sound.on ? "ON" : "OFF"}</span>`]; },
    echo: (a) => [esc(a.join(" "))],
    date: () => [new Date().toLocaleString("en-GB", { timeZone: P.timezone })+ " <span class='t-dim'>(Abu Dhabi)</span>"],
    sudo: () => ['<span class="t-err">Permission denied.</span> Nice try — security controls: enabled.'],
    rm: () => ['<span class="t-warn">rm:</span> refusing to break production. Try <span class="t-ok">scan</span> instead.'],
    exit: () => ['<span class="t-dim">There is no exit. Only</span> <span class="t-ok">hire</span><span class="t-dim">.</span>']
  };

  const run = (raw) => {
    const cmd = raw.trim();
    print(`<span class="t-prompt">nibras@uae</span><span class="t-dim">:~$</span> ${esc(cmd)}`, "t-cmd");
    if (!cmd) return;
    hist.push(cmd);
    hi = hist.length;
    const [name, ...args] = cmd.split(/\s+/);
    const key = name.toLowerCase();
    if (key === "clear" || key === "cls") { body.innerHTML = ""; return; }
    const fn = C[key];
    if (!fn) { Sound.err(); out([`<span class="t-err">command not found:</span> ${esc(name)} — type <span class="t-ok">help</span>`]); return; }
    const res = fn(args);
    if (res) out(res);
  };

  form.addEventListener("submit", (e) => { e.preventDefault(); run(input.value); input.value = ""; });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) input.value = hist[--hi]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; }
    else if (e.key === "Tab") {
      e.preventDefault();
      const m = Object.keys(C).filter((k) => k.startsWith(input.value.toLowerCase()));
      if (m.length === 1) input.value = m[0] + " ";
      else if (m.length > 1) out([`<span class="t-dim">${m.join("  ")}</span>`]);
    } else if (e.key.length === 1) Sound.key();
  });
  $$(".term-chips button").forEach((b) => b.addEventListener("click", () => { run(b.dataset.cmd); input.focus({ preventScroll: true }); }));
  body.addEventListener("click", (e) => { if (!e.target.closest("a") && !getSelection().toString()) input.focus({ preventScroll: true }); });

  const intro = () => out([
    '<span class="t-ok">Security lab v1.0</span> <span class="t-dim">— interactive session started</span>',
    "Welcome. This terminal actually works.",
    'Type <span class="t-ok">help</span> to see commands, or tap one below.',
    " "
  ], 140);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { intro(); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(body);
  } else intro();
}

/* =====================================================================
   WEBGL — reactive particle sphere (Three.js, lazy-loaded)
   ===================================================================== */
const NOISE_GLSL = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

async function initWebGL() {
  const canvas = $("#webgl");
  if (!canvas || reduceMotion) return;
  let THREE = window.THREE;
  if (!THREE) {
    try { THREE = await import("https://unpkg.com/three@0.160.0/build/three.module.js"); } catch { return; }
  }

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: small ? "low-power" : "high-performance" }); } catch { return; }
  const DPR = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setSize(innerWidth, innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
  camera.position.z = 6;
  const group = new THREE.Group();
  scene.add(group);

  const small = innerWidth < 768;
  const COUNT = small ? 2000 : 8000;
  const R = 1.6;
  const pos = new Float32Array(COUNT * 3);
  const rnd = new Float32Array(COUNT * 3);
  const scl = new Float32Array(COUNT);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    pos.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
    rnd.set([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1], i * 3);
    scl[i] = 0.35 + Math.random() * 0.9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRandom", new THREE.BufferAttribute(rnd, 3));
  geo.setAttribute("aScale", new THREE.BufferAttribute(scl, 1));

  const uniforms = {
    uTime: { value: 0 }, uDisperse: { value: 0 }, uScroll: { value: 0 },
    uMouse: { value: new THREE.Vector2(9, 9) }, uScreenMouse: { value: new THREE.Vector2(0, 0) },
    uHover: { value: 0 }, uPulse: { value: 0 }, uSize: { value: small ? 22 : 26 }, uPR: { value: DPR },
    uOpacity: { value: 1 },
    uColorA: { value: new THREE.Vector3(0x44 / 255, 0xb8 / 255, 1) },
    uColorB: { value: new THREE.Vector3(0x55 / 255, 0xf2 / 255, 0xa2 / 255) }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      ${NOISE_GLSL}
      uniform float uTime, uDisperse, uScroll, uHover, uPulse, uSize, uPR;
      uniform vec2 uMouse, uScreenMouse;
      attribute vec3 aRandom;
      attribute float aScale;
      varying float vMix; varying float vAlpha;
      void main(){
        vec3 dir = normalize(position);
        vec3 p = position;
        float n = snoise(dir * 1.4 + vec3(uTime * 0.22));
        float n2 = snoise(dir * 3.4 - vec3(uTime * 0.14)) * 0.5;
        p += dir * (n * 0.24 + n2 * 0.09);

        vec3 wdir = normalize(mat3(modelMatrix) * dir);
        float m = smoothstep(0.8, 0.0, distance(wdir.xy, uMouse)) * smoothstep(-0.2, 0.5, wdir.z) * uHover;
        p += dir * m * 0.5;
        float wave = sin(wdir.z * 12.0 - uTime * 9.0) * uPulse;
        p += dir * (wave * 0.12 + uPulse * 0.22);

        vec3 field = aRandom * vec3(9.0, 5.5, 3.0);
        float depthFactor = 0.5 + (aRandom.z * 0.5 + 0.5) * 0.9;
        field.y = mod(field.y + uScroll * 1.6 * depthFactor + 5.5, 11.0) - 5.5;
        field += vec3(
          sin(uTime * 0.45 + aRandom.y * 12.0) * 0.55 + uScreenMouse.x * 0.4 * depthFactor,
          cos(uTime * 0.38 + aRandom.x * 10.0) * 0.55 + uScreenMouse.y * 0.4 * depthFactor,
          sin(uTime * 0.3 + aRandom.z * 8.0) * 0.45
        );
        float delay = (aRandom.z * 0.5 + 0.5) * 0.5;
        float dd = smoothstep(delay, delay + 0.5, uDisperse);

        vec4 mvS = modelViewMatrix * vec4(p, 1.0);
        vec4 mvF = viewMatrix * vec4(field, 1.0);
        vec4 mv = mix(mvS, mvF, dd);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(uSize * aScale * uPR * (1.0 / max(-mv.z, 0.5)) * (1.0 + m * 1.4), 30.0 * uPR);
        vMix = clamp(n * 0.6 + 0.5 + m, 0.0, 1.0);
        vAlpha = mix(0.92, 0.65, dd) * mix(0.45 + 0.55 * smoothstep(-1.0, 0.6, wdir.z), 1.0, dd);
      }`,
    fragmentShader: `
      uniform vec3 uColorA, uColorB;
      uniform float uOpacity;
      varying float vMix; varying float vAlpha;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(mix(uColorA, uColorB, vMix), a * vAlpha * uOpacity);
      }`
  });
  group.add(new THREE.Points(geo, mat));

  const wireMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0x44b8ff), transparent: true, opacity: 0.14 });
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.05, 1)), wireMat);
  group.add(wire);

  // state
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, active: 0, last: 0 };
  let webglPaused = false;

  // Throttle pointermove on touch to prevent scroll jank
  if (isTouchDevice) {
    let lastPM = 0;
    addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (now - lastPM < 64) return; // ~15fps cap for touch
      lastPM = now;
      mouse.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / innerHeight) * 2 + 1;
      mouse.last = now;
    }, { passive: true });
  } else {
    addEventListener("pointermove", (e) => {
      mouse.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / innerHeight) * 2 + 1;
      mouse.last = performance.now();
    }, { passive: true });
  }
  addEventListener("pointerdown", () => { uniforms.uPulse.value = 1; Sound.click(); });
  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  });
  // Pause WebGL when tab is hidden to save battery
  document.addEventListener("visibilitychange", () => { webglPaused = document.hidden; });

  const endEl = $("#contact") || $(".cs-cta");
  const bgGrid = $(".bg-grid");
  const startDisperse = PAGE === "case" ? 0.65 : 0;
  const cur = { d: startDisperse, x: 0, y: 0, s: 1, op: 0, sc: 0 };
  const center = new THREE.Vector3();
  const halfH = Math.tan((45 * Math.PI) / 360) * 6;
  const clock = new THREE.Clock();

  const loop = () => {
    requestAnimationFrame(loop);
    if (webglPaused) return;
    const t = clock.getElapsedTime();
    const w = innerWidth, ih = innerHeight;
    const hp = clamp(scrollY / (ih * 0.9));
    let cp = 0;
    if (endEl) { const r = endEl.getBoundingClientRect(); cp = clamp((ih - r.top) / (ih * 0.85)); }

    const disperse = lerp(lerp(startDisperse, 1, hp), 0, cp);
    cur.d = lerp(cur.d, disperse, 0.06);
    cur.sc = lerp(cur.sc, scrollY / ih, 0.08);
    mouse.sx = lerp(mouse.sx, mouse.x, 0.05);
    mouse.sy = lerp(mouse.sy, mouse.y, 0.05);

    const baseX = w >= 1024 ? 1.75 : w >= 640 ? 0.9 : 0;
    const baseY = w < 640 ? 0.9 : 0;
    cur.x = lerp(cur.x, lerp(baseX, 0, cp), 0.05);
    cur.y = lerp(cur.y, lerp(baseY, 0, cp), 0.05);
    cur.s = lerp(cur.s, lerp(w < 640 ? 0.78 : 1, 0.82, cp), 0.05);
    cur.op = lerp(cur.op, lerp(w < 640 ? 0.75 : 1, 0.65, cp), 0.04);

    group.position.set(cur.x, cur.y, 0);
    group.scale.setScalar(cur.s);
    group.rotation.y += 0.0022;
    group.rotation.x = lerp(group.rotation.x, mouse.y * 0.25, 0.04);
    group.rotation.z = lerp(group.rotation.z, -mouse.x * 0.14, 0.04);
    wire.rotation.y -= 0.0045;
    wire.rotation.x += 0.0025;

    if (bgGrid) {
      bgGrid.style.backgroundPosition = `${Math.round(mouse.sx * -18)}px ${Math.round(-scrollY * 0.18 + mouse.sy * 18)}px`;
    }

    center.copy(group.position).project(camera);
    const rr = R * cur.s;
    uniforms.uMouse.value.set(((mouse.x - center.x) * halfH * camera.aspect) / rr, ((mouse.y - center.y) * halfH) / rr);
    uniforms.uScreenMouse.value.set(mouse.sx, mouse.sy);
    const recently = performance.now() - mouse.last < 1800 ? 1 : 0;
    uniforms.uHover.value = lerp(uniforms.uHover.value, recently * (1 - cur.d * 0.5), 0.05);
    uniforms.uPulse.value *= 0.955;
    uniforms.uDisperse.value = cur.d;
    uniforms.uScroll.value = cur.sc;
    uniforms.uOpacity.value = cur.op;
    uniforms.uTime.value = t;
    wireMat.opacity = (0.14 * (1 - cur.d) + 0.04 * cur.d) * cur.op;

    renderer.render(scene, camera);
  };
  requestAnimationFrame(loop);
}

/* =====================================================================
   BOOT
   ===================================================================== */
async function boot() {
  applyLinks();
  if (PAGE === "home") renderHome();
  if (PAGE === "case") renderCase();
  applyLinks();

  initSound();
  initClock();
  initCopy();
  initMenu();
  initLinks();
  initLenis();

  const heroTl = PAGE === "home" ? buildHeroIntro() : null;
  if (PAGE === "home") { initWork(); initMarquee(); initHomeScroll(); initTerminal(); }
  const caseIntro = PAGE === "case" ? initCaseScroll() : null;
  initSharedScroll();
  initScramble();
  initNav();
  initCursor();
  initMagnetic();
  initSpotlight();
  initWebGL();

  await runPreloader();
  flushReady();
  lenis?.start();
  heroTl?.play();
  caseIntro?.play();

  if (hasGSAP) {
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    addEventListener("load", () => ScrollTrigger.refresh());
  }
  if (location.hash && location.hash.length > 1) {
    setTimeout(() => { if (hasGSAP) ScrollTrigger.refresh(); scrollToTarget(location.hash, true); }, 120);
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
