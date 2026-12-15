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
  function moveBar(change){
    const bar = document.getElementById("tabs");
    if (!bar || bar.hidden){ change(); return; }
    const before = bar.getBoundingClientRect();
    change();
    const after = bar.getBoundingClientRect();
    const dx = before.left - after.left, dy = before.top - after.top;
    const sx = before.width / (after.width || 1);
    try{
      bar.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${sx},1)`, transformOrigin: "0 0" },
        { transform: "none", transformOrigin: "0 0" }
      ], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    }catch(e){}
  }

  function lessonIdOf(url){
    try{ return new URL(url, location.href).searchParams.get("id"); }catch(e){ return null; }
  }

  function open(url, fromHistory){
    let entry = frames.find(f => f.url === url);
    if (!entry){
      const frame = document.createElement("iframe");
      frame.className = "op-frame";
      frame.title = "Lesson";
      frame.src = url;
      entry = { url, frame };
      makeHolder().appendChild(frame);
      /* The lesson page names itself once its lesson has arrived, after its
         load event, so the title is watched rather than read once. */
      frame.addEventListener("load", () => {
        try{
          const doc = frame.contentDocument;
          const copy = () => { if (showing === entry) document.title = doc.title; };
          new MutationObserver(copy).observe(doc.head, { subtree: true, childList: true, characterData: true });
          copy();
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
    if (!was) moveBar(() => document.body.classList.add("op-in"));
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
