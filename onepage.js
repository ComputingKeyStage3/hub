/* One page (trial). The home page stays loaded and a lesson opens inside it,
   in a frame, rather than the browser leaving for lesson.html. Off unless
   this browser has hub_onepage set, which only the hidden switch does: five
   presses on the logo at the top of the home page, inside three seconds.

   The lesson page goes in a frame rather than being merged into this page
   because it is fifteen thousand lines of scripts that each assume they own
   the window. preview.html already runs it in a frame for every builder
   preview, so that is a shape it is known to work in.

   Frames are kept once opened, up to KEEP of them, so going from today's
   lesson to last week's feedback and back finds today's lesson exactly where
   it was left, typing and scroll included. */
(function(){
  "use strict";
  const KEY = "hub_onepage";
  const KEEP = 3;
  const on = () => { try{ return localStorage.getItem(KEY) === "1"; }catch(e){ return false; } };

  /* The switch. A logo is the one thing on the page nobody has a reason to
     press five times. */
  let presses = [];
  function flip(){
    const now = !on();
    try{ now ? localStorage.setItem(KEY, "1") : localStorage.removeItem(KEY); }catch(e){}
    note(now ? "One page trial is on" : "One page trial is off");
  }
  function note(text){
    const n = document.createElement("div");
    n.className = "op-note"; n.textContent = text;
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 2200);
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest(".brandtitle")) return;
    const t = Date.now();
    presses = presses.filter(p => t - p < 3000).concat(t);
    if (presses.length >= 5){ presses = []; flip(); }
  });

  const frames = [];        // { url, frame }, most recently used last
  let showing = null;       // the entry on screen, or null for home
  let holder = null;

  function makeHolder(){
    if (holder) return holder;
    holder = document.createElement("div");
    holder.id = "opHolder";
    document.body.appendChild(holder);
    return holder;
  }

  /* The tab bar travels from where it sits on the home page to the top
     strip. Measured before and after the class changes and played with
     element.animate, because style.css stops every CSS transition for
     reduced motion and every school machine asks for reduced motion. */
  /* Each tab is moved on its own from where it was to where it lands, so the
     row stays centred all the way rather than sliding in from the left.
     Transforms only: they run off the main thread, which matters because a
     lesson page starting up is the busiest thing this site does. */
  const MOVE_MS = 560;
  function moveBar(change){
    const bar = document.getElementById("tabs");
    if (!bar || bar.hidden){ change(); return; }
    const buttons = [...bar.querySelectorAll("button")];
    const before = buttons.map(b => b.getBoundingClientRect());
    change();
    buttons.forEach((b, i) => {
      const a = b.getBoundingClientRect(), was = before[i];
      if (!a.width || !was.width) return;
      const dx = was.left + was.width / 2 - (a.left + a.width / 2);
      const dy = was.top + was.height / 2 - (a.top + a.height / 2);
      try{
        b.animate([
          { transform: `translate(${dx}px,${dy}px) scale(${was.width / a.width},${was.height / a.height})` },
          { transform: "none" }
        ], { duration: MOVE_MS, delay: i * 25, easing: "cubic-bezier(.45,0,.2,1)", fill: "backwards" });
      }catch(e){}
    });
  }
  /* The lesson's bar keeps its middle free for the tabs, as wide as they
     really are, and the tabs sit on the middle of its first row. */
  function fitBar(entry){
    const bar = document.getElementById("tabs");
    try{
      const doc = entry.frame.contentDocument;
      if (!bar || !doc || !doc.documentElement.classList.contains("in-shell")) return;
      doc.documentElement.style.setProperty("--op-tabs-w", (bar.offsetWidth + 24) + "px");
      if (innerWidth <= 640){ document.body.style.removeProperty("--op-tabs-top"); return; }
      const start = doc.querySelector(".topbar > .bar-start");
      if (!start) return;
      const r = start.getBoundingClientRect();
      document.body.style.setProperty("--op-tabs-top", Math.round(r.top + r.height / 2 - bar.offsetHeight / 2) + "px");
    }catch(e){}
  }
  window.addEventListener("resize", () => { if (showing) fitBar(showing); });

  function lessonIdOf(url){
    try{ return new URL(url, location.href).searchParams.get("id"); }catch(e){ return null; }
  }

  function open(url, fromHistory){
    let entry = frames.find(f => f.url === url);
    if (!entry){
      const frame = document.createElement("iframe");
      frame.className = "op-frame";
      frame.title = "Lesson";
      entry = { url, frame };
      /* The lesson starts loading once the tabs have finished moving. A
         lesson page starting up in the same moment is what made the first
         move stutter. */
      setTimeout(() => { frame.src = url; }, showing ? 0 : MOVE_MS + 40);
      makeHolder().appendChild(frame);
      /* The lesson page names itself once its lesson has arrived, after its
         load event, so the title is watched rather than read once. */
      frame.addEventListener("load", () => {
        try{
          const doc = frame.contentDocument;
          const copy = () => { if (showing === entry) document.title = doc.title; };
          new MutationObserver(copy).observe(doc.head, { subtree: true, childList: true, characterData: true });
          copy();
          fitBar(entry);
          new ResizeObserver(() => { if (showing === entry) fitBar(entry); }).observe(doc.querySelector(".topbar") || doc.body);
          frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        }catch(e){}
      });
      while (frames.length >= KEEP){
        /* The oldest goes, never the one on screen. Taking the frame out
           of the page unloads it, which is when the lesson page saves on
           its own way out. */
        const i = frames.findIndex(f => f !== showing);
        if (i < 0) break;
        frames.splice(i, 1)[0].frame.remove();
      }
    } else frames.splice(frames.indexOf(entry), 1);
    frames.push(entry);
    frames.forEach(f => f.frame.classList.toggle("on", f === entry));
    const was = showing;
    showing = entry;
    if (!was){
      moveBar(() => document.body.classList.add("op-in"));
      try{ holder.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOVE_MS * 0.6 }); }catch(e){}
    }
    if (entry.frame.src) fitBar(entry);
    try{ document.title = entry.frame.contentDocument.title || document.title; }catch(e){}
    if (!fromHistory){
      const id = lessonIdOf(url);
      history.pushState({ op: url }, "", "index.html?lesson=" + encodeURIComponent(id || ""));
    }
    try{ entry.frame.focus(); }catch(e){}
  }

  function home(fromHistory, tab){
    if (!showing){ if (tab) pickTab(tab); return; }
    showing = null;
    frames.forEach(f => f.frame.classList.remove("on"));
    moveBar(() => document.body.classList.remove("op-in"));
    document.title = homeTitle;
    if (!fromHistory) history.pushState({ op: null }, "", tab ? "index.html?tab=" + tab : "index.html");
    if (tab) pickTab(tab);
    /* A lesson just finished may have moved to Past, so look again, quietly. */
    try{ const r = document.getElementById("refTab"); if (r && !r.hidden) r.click(); }catch(e){}
  }
  function pickTab(tab){
    const id = { lessons:"tabLessons", results:"tabResults", homework:"tabHome", practice:"tabPractice" }[tab];
    const b = id && document.getElementById(id);
    if (b) b.click();
  }

  /* Sign-out has to take every lesson frame with it, or the next student
     at this computer could press Back into the last one's lesson. */
  function dropAll(){
    frames.splice(0).forEach(f => f.frame.remove());
    showing = null;
    document.body.classList.remove("op-in");
  }

  const homeTitle = document.title;

  /* A lesson card, a result card or anything else that leads to a lesson.
     Guests (a cover lesson reached through Forgot password) keep the old
     way: their sign-in is a different thing and nothing here was tried
     against it. */
  document.addEventListener("click", (e) => {
    if (!on() || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank") return;
    const href = a.getAttribute("href");
    if (!/^lesson\.html\?id=/.test(href) || /[?&]guest=/.test(href)) return;
    e.preventDefault();
    open(href);
  });

  /* A tab pressed while a lesson is showing brings home back first; the
     tab's own handler then runs as it always has. */
  document.addEventListener("click", (e) => {
    if (!showing) return;
    const b = e.target.closest && e.target.closest("#tabs button");
    if (b && b.id !== "refTab") home(false);
  }, true);

  window.addEventListener("popstate", (e) => {
    if (!on()) return;
    const url = e.state && e.state.op;
    if (url) open(url, true); else home(true);
  });

  /* Called by the lesson page inside the frame, for its Home links. */
  window.hubOnePage = {
    home(href){
      let tab = null;
      try{ tab = new URL(href || "index.html", location.href).searchParams.get("tab"); }catch(e){}
      home(false, tab);
    },
    on
  };

  /* Wrap the sign-out tidy-up so it takes the frames too. forgetEverything
     is a global function declaration, so every caller reaches this one. */
  function wrapForget(){
    const f = window.forgetEverything;
    if (typeof f !== "function" || f.opWrapped) return;
    const w = function(){ dropAll(); return f.apply(this, arguments); };
    w.opWrapped = true;
    window.forgetEverything = w;
  }

  function start(){
    wrapForget();
    if (!on()) return;
    /* Arriving at index.html?lesson= (a refresh inside a lesson, or Back
       from somewhere else) opens that lesson again. */
    const id = new URLSearchParams(location.search).get("lesson");
    if (id && localStorage.getItem("hub_token")){
      const url = "lesson.html?id=" + encodeURIComponent(id);
      history.replaceState({ op: null }, "", "index.html");
      open(url);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
