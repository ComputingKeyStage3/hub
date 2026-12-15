/* One page for teachers (trial). The console stays loaded, and the lesson
   builder and the marking page open inside it rather than in its place. Off
   unless this browser has hub_onepage_teacher set, which only five presses
   on the version number in the Changelog pop-up does.

   Every way into the builder or marking already goes through consoleNav.go
   (teacher.js), so that is the one place that asks whether to open in here.
   The two pages go in frames rather than being merged into admin.html: each
   is thousands of lines of script that owns its window, with names in common.

   One of each is kept, so a teacher can go between the lesson being built
   and the marking and find both as they were left. They are listed in the
   side menu while they are open. Three things a page load used to do for
   free have to be done here:

     Unsaved work  a page is never thrown away while it holds any, without
                   asking (teacherPageState in author.html and work.html)
     Fresh lists   once something has been saved in a frame, the console
                   reads its lists again on the way back (saved, refresh)
     Back          each opening is a step in the history, marked with tp, so
                   Back and a refresh both land where they should

   Classic script in the head: the console's own names (show, openModal, cat
   and so on) are read when they are used, never as this loads. */
(function(){
  "use strict";
  const KEY = "hub_onepage_teacher";
  /* Offline there is no side menu and no marking, so there is nothing to try. */
  const offline = () => !!(window.HUB && window.HUB.OFFLINE);
  const on = () => { try{ return !offline() && localStorage.getItem(KEY) === "1"; }catch(e){ return false; } };
  const paintSwitch = () => {
    if (on()) document.documentElement.dataset.teacherone = "on";
    else delete document.documentElement.dataset.teacherone;
  };
  paintSwitch();

  const KINDS = {
    "author.html": { kind:"builder", label:"Lesson builder", icon:"lessons" },
    "work.html":   { kind:"marking", label:"Marking",        icon:"clipboard" }
  };
  const pageOf = (url) => KINDS[String(url).split(/[?#]/)[0]] || null;
  const open = {};            // builder and marking, each { kind, label, icon, url, frame }
  let showing = null;         // the one on screen, or null for the console
  let savedSince = false;     // something was saved in a frame since the lists were read
  let holder = null;
  let consoleTitle = "";
  let managing = "";          // the lesson whose Manage was open on the way in

  function stateOf(entry){
    let s = null;
    try{ s = entry.frame.contentWindow.teacherPageState(); }catch(e){}
    return s || { unsaved:false, name:"" };
  }

  /* ---------- the frames ---------- */
  function make(url){
    const page = pageOf(url);
    if (!holder){
      holder = el("div");
      holder.id = "tpHolder";
      const dots = el("div","load-dots");
      for (let i = 0; i < 3; i++) dots.appendChild(el("span"));
      holder.appendChild(dots);
      document.body.appendChild(holder);
    }
    const frame = document.createElement("iframe");
    frame.className = "tp-frame";
    frame.title = page.label;
    frame.setAttribute("allow", "fullscreen");
    const entry = { kind: page.kind, label: page.label, icon: page.icon, url: url, frame: frame };
    /* Both pages name themselves once their lesson has arrived. */
    frame.addEventListener("load", () => {
      try{
        const doc = frame.contentDocument;
        const copy = () => { if (showing === entry) document.title = doc.title; };
        new MutationObserver(copy).observe(doc.head, { subtree:true, childList:true, characterData:true });
        copy();
      }catch(e){}
      if (showing === entry) focusFrame();
    });
    frame.src = url;
    holder.appendChild(frame);
    open[page.kind] = entry;
    return entry;
  }
  function drop(entry){
    if (!entry) return;
    entry.frame.remove();
    if (open[entry.kind] === entry) delete open[entry.kind];
  }
  function focusFrame(){
    if (!showing) return false;
    try{ showing.frame.contentWindow.focus(); }catch(e){}
    return true;
  }

  function viewNow(){ return VIEWS.find(v => $(v) && !$(v).hidden) || ""; }
  function step(extra){
    const was = Object.assign({}, history.state || { view: viewNow() });
    delete was.tp; delete was.modal;
    try{ history.pushState(Object.assign(was, extra), "", location.pathname + location.search); }catch(e){}
  }

  function reveal(entry, fromHistory){
    if (!showing) consoleTitle = document.title;
    const same = showing === entry;
    showing = entry;
    Object.keys(open).forEach(k => {
      open[k].frame.classList.toggle("on", open[k] === entry);
      open[k].frame.inert = open[k] !== entry;
    });
    document.body.classList.add("tp-in");
    try{ document.title = entry.frame.contentDocument.title || entry.label; }catch(e){}
    if (!fromHistory && !same) step({ tp: entry.url });
    focusFrame();
  }
  function hide(){
    showing = null;
    document.body.classList.remove("tp-in");
    Object.keys(open).forEach(k => { open[k].frame.classList.remove("on"); open[k].frame.inert = true; });
    document.title = consoleTitle;
  }

  /* ---------- going in ---------- */
  /* The same lesson, or the same class's work, as the page already open? */
  function sameAs(entry, url){
    if (entry.url === url) return true;
    const q = new URL(url, location.href).searchParams;
    return entry.kind === "builder" && !!q.get("edit") && !q.get("version") && q.get("edit") === stateOf(entry).id;
  }
  async function go(url){
    const page = pageOf(url);
    if (showing && showing.url === url) return;
    /* A pop-up has its own step in the history, and closing one is only over
       when that step has been stepped off. */
    const from = lastManaged();
    if (!$("tmodal").hidden) await closeModal();
    if (!showing) managing = from;
    const kept = open[page.kind];
    if (kept){
      if (stateOf(kept).unsaved){
        if (sameAs(kept, url)){ reveal(kept); return; }
        askFirst(kept, "Open the other one", () => { drop(kept); reveal(make(url)); });
        return;
      }
      /* Nothing to lose, so it is loaded again: a class's work moves on, and
         a lesson may have been changed somewhere else since. */
      drop(kept);
    }
    reveal(make(url));
  }
  function askFirst(entry, label, then){
    openModal(box => {
      box.appendChild(el("h2","","That is not saved yet"));
      box.appendChild(el("p","modal-text", "“" + (stateOf(entry).name || entry.label) +
        "” has changes that have not been saved. Go back to it to save them, or carry on and lose them."));
      const back = el("button","btn-primary modal-cta","Go back to it");
      back.addEventListener("click", async () => { await closeModal(); reveal(entry); });
      const lose = el("button","btn-ghost modal-stay", label + " and lose the changes");
      lose.addEventListener("click", async () => { await closeModal(); then(); });
      box.appendChild(back); box.appendChild(lose);
    });
  }

  /* ---------- coming back ---------- */
  function home(){
    if (!showing) return;
    hide();
    step({});
    backToManage(refresh());
  }
  /* On a narrow screen Manage is a pop-up, which closed as the page opened
     from it, so it is put back. On a wider one it is a panel that has stayed
     where it was, scroll and all: that is only drawn again when something
     was saved, since the lesson in it may be what changed. */
  async function backToManage(ready){
    const id = managing;
    managing = "";
    const saved = await ready;
    if (!id || showing || !$("tmodal").hidden) return;
    if (saved || $("manageView").hidden) manageLesson(id);
  }
  /* Only when something was saved: a look at a class's work and back again
     should find the console exactly as it was. */
  async function refresh(){
    if (!savedSince) return false;
    savedSince = false;
    window.dispatchEvent(new Event("hubsaved"));
    try{ workCache = { key:"", rows:[], t:0 }; }catch(e){}
    try{ await loadCatalogue(true); }catch(e){ return true; }
    if (showing || !$("tmodal").hidden) return true;
    const v = viewNow();
    if (v === "progressView") openProgressView(true);
    else if (v === "studentView" && window.studentProfile) window.studentProfile.reopen(window.studentProfile.username());
    else if (window.consoleUI) window.consoleUI.repaint();
    return true;
  }

  /* The console's side menu is the way out to anywhere else. Caught before
     the item's own handler, which then shows its screen as it always does.
     The step added is an empty one, because show() fills an empty step in
     rather than adding another after it. Changelog and Settings are pop-ups
     and open over whatever is on screen. */
  document.addEventListener("click", (e) => {
    if (!showing || !e.target.closest) return;
    const item = e.target.closest("#rail .rail-item[data-go], #rail .rail-brand");
    if (!item || item.dataset.go === "log" || item.dataset.go === "settings") return;
    hide();
    managing = "";
    try{ history.pushState(null, "", location.pathname + location.search); }catch(err){}
    setTimeout(refresh, 0);
  }, true);

  window.addEventListener("popstate", (e) => {
    if (!on()) return;
    /* a pop-up closing, which the console sees to */
    if (pendingBacks.length || !$("tmodal").hidden) return;
    const st = e.state;
    if (!st || !st.view) return;
    const page = st.tp && pageOf(st.tp);
    if (!page){ if (showing){ hide(); backToManage(refresh()); } return; }
    const kept = open[page.kind];
    if (kept && (kept.url === st.tp || stateOf(kept).unsaved)){ reveal(kept, true); return; }
    drop(kept);
    reveal(make(st.tp), true);
  });

  /* ---------- the menu ---------- */
  function paintOpen(){
    const rail = $("rail");
    if (!rail) return;
    let box = $("tpOpen");
    if (!box){
      box = el("div","tp-open");
      box.id = "tpOpen";
      rail.insertBefore(box, rail.querySelector(".rail-sep"));
    }
    box.innerHTML = "";
    const list = Object.keys(open).map(k => open[k]);
    box.hidden = !list.length;
    if (list.length) box.appendChild(el("p","tp-open-head","Open now"));
    list.forEach(entry => {
      const s = stateOf(entry);
      const row = el("div","tp-open-row");
      const b = el("button","rail-item");
      b.type = "button";
      b.innerHTML = window.hubUI.icon(entry.icon, 20);
      const words = el("span","rail-words");
      words.appendChild(el("b","", s.name || entry.label));
      words.appendChild(el("small", s.unsaved ? "unsaved" : "", entry.label + (s.unsaved ? " · Not saved" : "")));
      b.appendChild(words);
      b.title = s.name || entry.label;
      b.addEventListener("click", () => reveal(entry));
      const x = el("button","btn-ghost iconbtn tp-open-x");
      x.type = "button";
      x.innerHTML = window.hubUI.icon("close", 14);
      x.title = "Close";
      x.setAttribute("aria-label", "Close " + (s.name || entry.label));
      x.addEventListener("click", () => {
        const shut = () => { if (showing === entry) home(); drop(entry); paintOpen(); };
        if (!stateOf(entry).unsaved){ shut(); return; }
        window.consoleMenu.close();
        askFirst(entry, "Close it", shut);
      });
      row.appendChild(b); row.appendChild(x);
      box.appendChild(row);
      if (showing === entry){
        rail.querySelectorAll(".rail-item.on").forEach(o => { o.classList.remove("on"); o.removeAttribute("aria-current"); });
        b.classList.add("on"); b.setAttribute("aria-current", "page");
      }
    });
    if (!showing && window.consoleUI) window.consoleUI.paintRail(viewNow());
  }

  /* ---------- the switch ---------- */
  let presses = [];
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest(".changesnow")) return;
    const t = Date.now();
    presses = presses.filter(p => t - p < 3000).concat(t);
    if (presses.length < 5) return;
    presses = [];
    flip();
  });
  function flip(){
    const say = (w, o) => window.hubUI.toast(w, o);
    if (offline()){ say("The one page trial needs the server."); return; }
    const now = !on();
    if (!now){
      const held = Object.keys(open).map(k => open[k]).find(x => stateOf(x).unsaved);
      if (held){ say("Save “" + (stateOf(held).name || held.label) + "” first, then switch the trial off.", { kind:"error" }); return; }
    }
    try{ now ? localStorage.setItem(KEY, "1") : localStorage.removeItem(KEY); }catch(e){}
    if (!now){
      if (showing) hide();
      Object.keys(open).forEach(k => drop(open[k]));
      paintOpen();
    }
    if (window.consoleMenu) window.consoleMenu.close();
    paintSwitch();
    say(now ? "One page trial is on" : "One page trial is off");
  }

  /* ---------- a refresh with a page open ----------
     The step in the history outlives the refresh, so it says what was open.
     Waits for the console to be signed in and drawn, since the page opens
     over it and Back has to find it there. */
  function reopen(){
    const want = on() && history.state && history.state.tp;
    if (!want || !pageOf(want)) return;
    const timer = setInterval(() => {
      const v = window.consoleReady && window.consoleMenu ? viewNow() : "";
      if (!v || v === "keyView" || v === "whoView" || !$("loadScreen").hidden) return;
      clearInterval(timer);
      if (!showing && history.state && history.state.tp === want) reveal(make(want), true);
    }, 80);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", reopen);
  else reopen();

  window.teacherPage = {
    on: on,
    takes: (url) => on() && !!pageOf(url),
    open: go,
    home: home,
    menu: () => { paintOpen(); window.consoleMenu.open(); },
    saved: () => { if (showing) savedSince = true; },
    focusFrame: focusFrame
  };
  /* The console's own menu button opens the same menu. */
  document.addEventListener("click", (e) => {
    if (on() && e.target.closest && e.target.closest("#railToggle")) paintOpen();
  }, true);
})();
