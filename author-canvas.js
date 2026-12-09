/* The new builder layout: the lesson page large in the middle, a settings
   panel coming in from the right for whatever is clicked.

   It sits beside the old layout rather than replacing it, switched from the
   ⋯ menu and remembered per browser (hub_builder_ui), until the old one is
   retired. Nothing here changes what a lesson is: every edit lands in the
   same `lesson` object through the same fields the old editors write, so a
   lesson saved from either layout is the same lesson.

   The preview side is edit-mode.js, inside the lesson page. It reaches here
   through preview.html as hubPick, hubUnpick, hubEdit, hubEditDone and hubAdd.

   Only on a wide screen for now. The compact builder (below 1100px) keeps
   its own layout until the panel has a narrow form of its own. */
(function(){
  const KEY = "hub_builder_ui";
  let want = false;
  try{ want = localStorage.getItem(KEY) === "canvas"; }catch(e){}
  const root = document.documentElement;
  const active = () => want && root.dataset.build !== "compact";

  /* The lesson page in the preview reads this as it starts. sessionStorage
     is shared by the frames of this tab and by nothing else, so the old
     layout in another tab is never put into edit mode by this one. */
  function tellFrames(){
    try{
      if (active()) sessionStorage.setItem("hub_canvas", "1");
      else sessionStorage.removeItem("hub_canvas");
    }catch(e){}
    root.dataset.ui = active() ? "canvas" : "";
  }
  tellFrames();

  function switchLayout(){
    try{ localStorage.setItem(KEY, want ? "" : "canvas"); }catch(e){}
    /* A fresh start rather than swapping the page round in place: the
       preview has to load again in or out of edit mode anyway. */
    location.reload();
  }

  /* ---------- the panel ----------
     The old list is still drawn in full by render(). Here it is cut down to
     the one task that is open: everything that is not that card, or on the
     way up to it, is hidden. Working from whatever render() drew, rather
     than drawing a panel of its own, is what keeps every task's editor
     exactly the editor it has always been. */
  function openCard(list){
    return Array.from(list.querySelectorAll(".bcard")).find(c =>
      c.__block && c.__block.type !== "page" && c.__block.folded === false) || null;
  }
  function trimPanel(){
    if (!active()) return;
    const list = document.getElementById("list");
    if (!list) return;
    moveBars(list);
    list.querySelectorAll(".cv-hide").forEach(x => x.classList.remove("cv-hide"));
    const c = openCard(list);
    root.classList.toggle("cv-open", !!c);
    if (!c) return;
    for (let at = c; at && at !== list; at = at.parentElement){
      Array.from(at.parentElement.children).forEach(sib => {
        if (sib !== at && !sib.classList.contains("cv-close")) sib.classList.add("cv-hide");
      });
    }
    if (!list.querySelector(":scope > .cv-close")){
      const x = document.createElement("button");
      x.type = "button";
      x.className = "cv-close";
      x.title = "Close (Esc)";
      x.setAttribute("aria-label", "Close the settings");
      x.textContent = "✕";
      x.addEventListener("click", closePanel);
      list.prepend(x);
    }
  }

  /* The pages, and the open page's own title and buttons, live in a bar
     above everything rather than in the panel, which is shut most of the
     time. They are drawn fresh by every render(), so they are moved across
     every time, and whatever was there from last time goes. */
  function moveBars(list){
    const bar = document.getElementById("cvBar");
    if (!bar) return;
    const strip = list.querySelector("#pageStrip");
    const top = list.querySelector(".pv-top");
    if (!strip && !top) return;
    bar.innerHTML = "";
    if (strip) bar.appendChild(strip);
    if (top) bar.appendChild(top);
  }

  function closePanel(){
    const page = typeof openPageRef !== "undefined" ? openPageRef : null;
    const fold = (arr) => (arr || []).forEach(b => {
      if (!b || b.type === "page") return;
      b.folded = true;
      if (b.blocks) fold(b.blocks);
      if (b.options) b.options.forEach(o => fold(o.blocks));
    });
    if (page) fold(page.blocks);
    render();
    const frame = document.getElementById("prev");
    try{ frame.contentWindow.postMessage({ hubUnpickDown: true }, location.origin); }catch(e){}
  }

  /* ---------- edits made on the page itself ---------- */
  function apply(edit){
    const b = compiledBlocks.get(edit.id);
    if (!b) return false;
    const v = edit.value;
    switch (edit.field){
      case "title":
        if (b.type === "text") b.heading = v; else b.title = v;
        break;
      case "html":
        /* An older paragraph kept its heading inside its HTML, and the page
           took it out to draw it. Written back without it, the heading
           would be lost, so it moves to where newer ones keep it first. */
        if (b.type === "text" && b.heading === undefined){
          const was = document.createElement("div");
          was.innerHTML = b.html || "";
          const h = was.querySelector("h2");
          b.heading = h ? h.textContent : (b.title || "");
        }
        b.html = v;
        break;
      case "picWidth":
        b.size = "custom"; b.width = v;
        break;
      case "align":
        b.align = v === "left" ? "" : v;
        break;
      default: return false;
    }
    /* Not schedulePreview: the page already shows this, and reloading it
       under the teacher's caret is the one thing typing on it cannot have.
       The next refresh, for any reason, compiles from `lesson` and so has it. */
    saveDraft();
    return true;
  }

  /* Where in the lesson a new task goes when a + on the page is pressed. */
  function addAt(spot){
    const ref = compiledBlocks.get(spot.after || spot.before);
    if (!ref) return;
    let hit = null;
    (function walk(arr, holder){
      (arr || []).forEach(b => {
        if (hit || !b) return;
        if (b === ref){ hit = { arr, holder }; return; }
        if (b.blocks) walk(b.blocks, b);
        if (b.options) b.options.forEach(o => walk(o.blocks, b));
      });
    })(lesson.blocks, null);
    if (!hit) return;
    const i = hit.arr.indexOf(ref) + (spot.after ? 1 : 0);
    const inside = hit.holder && hit.holder.type !== "page" ? hit.holder.type : undefined;
    openTaskPicker(hit.arr, inside, i);
  }

  window.addEventListener("message", (e) => {
    if (!active()) return;
    const frame = document.getElementById("prev");
    if (!frame || e.source !== frame.contentWindow || !e.data) return;
    const d = e.data;
    if (d.hubUnpick) closePanel();
    else if (d.hubEdit) apply(d.hubEdit);
    /* the panel catches up once the teacher is done with that text */
    else if (d.hubEditDone){ if (root.classList.contains("cv-open")) render(); }
    else if (d.hubAdd) addAt(d.hubAdd);
    /* hubPick is author-extras.js's, which opens the task; trimPanel follows */
  });

  function setUp(){
    tellFrames();
    const menu = document.getElementById("moreMenu");
    if (menu){
      const b = document.createElement("button");
      b.type = "button";
      b.id = "cvSwitch";
      b.textContent = want ? "Back to the old layout" : "Try the new layout";
      b.addEventListener("click", switchLayout);
      menu.appendChild(b);
    }
    if (!active()) return;
    const build = document.querySelector(".build");
    if (build && !document.getElementById("cvBar")){
      const bar = document.createElement("div");
      bar.id = "cvBar";
      bar.className = "cv-bar";
      build.before(bar);
    }
    const list = document.getElementById("list");
    if (list) new MutationObserver(trimPanel).observe(list, { childList: true });
    trimPanel();
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !root.classList.contains("cv-open")) return;
      if (document.querySelector(".modal-back:not([hidden])")) return;
      closePanel();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setUp);
  else setUp();
})();
