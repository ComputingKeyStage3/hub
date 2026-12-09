/* The lesson page as the new builder's canvas.

   Only inside the builder's preview, and only when the builder has said it is
   using the new layout (sessionStorage hub_canvas, which the preview's frames
   share with the builder's tab). The page is drawn by exactly the code a
   student gets; this file then makes parts of it editable where they sit and
   tells the builder what changed. It never redraws anything itself: a
   redraw would throw the caret away mid-word, so the builder writes the
   change into the lesson without reloading the preview, and only reloads it
   once the teacher has finished with that piece of text.

   Messages go to window.parent, which is preview.html, which passes them up. */
(function(){
  let on = false;
  try{ on = sessionStorage.getItem("hub_canvas") === "1"; }catch(e){}
  if (!on || window.parent === window || window.top === window.parent) return;
  if (new URLSearchParams(location.search).get("builder") === null) return;

  const up = (data) => {
    try{ window.parent.postMessage(data, location.origin === "null" ? "*" : location.origin); }catch(e){}
  };
  document.documentElement.classList.add("canvasedit");
  /* Kept in here rather than in style.css: a student's page never needs a
     line of it, and this file is only ever active inside the builder. */
  const css = document.createElement("style");
  css.textContent = `
    .canvasedit .pg-item{position:relative; border-radius:8px; outline:1px solid transparent;
      outline-offset:6px; transition:outline-color .12s; cursor:pointer}
    .canvasedit .pg-item:hover{outline-color:color-mix(in srgb, var(--amber, #DC8A3E) 45%, transparent)}
    .canvasedit .pg-item.cv-picked{outline:2px solid var(--amber, #DC8A3E)}
    .canvasedit .cv-text{cursor:text; border-radius:3px}
    .canvasedit .cv-text:focus{outline:1px dashed var(--muted, #888); outline-offset:3px}
    .canvasedit .cv-text:empty::before{content:attr(data-cv-empty); color:var(--muted, #888); font-weight:400}
    .canvasedit .pg-item:not(:has(> .pg-h)) > section > .prose:empty::before{content:"Type here"; color:var(--muted, #888)}
    .canvasedit .cv-pic{position:relative; cursor:grab; touch-action:none}
    .canvasedit .cv-pic:active{cursor:grabbing}
    .canvasedit .cv-resize{position:absolute; right:-6px; bottom:-6px; width:14px; height:14px;
      background:var(--panel, #fff); border:2px solid var(--amber, #DC8A3E); border-radius:3px;
      cursor:nwse-resize; touch-action:none; opacity:0}
    .canvasedit .pg-item:hover .cv-resize, .canvasedit .pg-item.cv-picked .cv-resize{opacity:1}
    .canvasedit .pg-item[data-cv-where]::after{content:"Drop on the " attr(data-cv-where);
      position:absolute; top:-26px; left:50%; transform:translateX(-50%); font-size:12px;
      background:var(--text, #222); color:var(--panel, #fff); padding:2px 8px; border-radius:4px}
    .canvasedit .cv-add{display:block; width:28px; height:28px; margin:2px auto; padding:0;
      border:1px solid var(--line, #ccc); border-radius:50%; background:var(--panel, #fff);
      color:var(--muted, #888); font-size:18px; line-height:1; cursor:pointer; opacity:0;
      transition:opacity .12s}
    .canvasedit .cv-add:hover, .canvasedit .cv-add:focus-visible,
    .canvasedit .pg-item:hover + .cv-add{opacity:1; border-color:var(--amber, #DC8A3E); color:var(--amber, #DC8A3E)}
  `;
  document.head.appendChild(css);

  /* What the teacher types is the lesson's HTML, so what the page added to
     it for drawing comes off again: the address put on a picture kept by id,
     and the scroller put round a table. */
  function cleanHtml(holder){
    const copy = holder.cloneNode(true);
    copy.querySelectorAll("img[data-img]").forEach(img => img.removeAttribute("src"));
    copy.querySelectorAll(".rt-tscroll").forEach(box => {
      while (box.firstChild) box.parentNode.insertBefore(box.firstChild, box);
      box.remove();
    });
    copy.querySelectorAll("[contenteditable]").forEach(x => x.removeAttribute("contenteditable"));
    return copy.innerHTML;
  }

  function idOf(node){
    const item = node && node.closest && node.closest(".pg-item");
    return item && item.dataset.blockId || "";
  }

  let picked = "";
  function pick(id){
    if (id === picked) return;
    picked = id;
    document.querySelectorAll(".pg-item.cv-picked").forEach(x => x.classList.remove("cv-picked"));
    if (id){
      const item = Array.from(document.querySelectorAll(".pg-item")).find(x => x.dataset.blockId === id);
      if (item) item.classList.add("cv-picked");
    }
    up(id ? { hubPick: id } : { hubUnpick: true });
  }

  /* Text that can be typed into where it is. Each kind says which field of
     the task it is; the builder decides what that field is called on each
     kind of task. */
  function makeEditable(node, field){
    if (node.__cv) return;
    node.__cv = true;
    node.contentEditable = "true";
    node.spellcheck = true;
    node.classList.add("cv-text");
    node.dataset.cvField = field;
    if (field === "title") node.dataset.cvEmpty = "Add a heading";
    let sent = false;
    node.addEventListener("input", () => {
      sent = true;
      const value = field === "html" ? cleanHtml(node) : node.innerText.replace(/\n+$/, "");
      up({ hubEdit: { id: idOf(node), field, value } });
    });
    node.addEventListener("blur", () => {
      if (sent) up({ hubEditDone: { id: idOf(node) } });
      sent = false;
    });
    /* A heading is one line, so Enter finishes it rather than adding one. */
    if (field === "title"){
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter"){ e.preventDefault(); node.blur(); }
      });
    }
  }

  /* A picture can be dragged to the left, the middle or the right of the
     page, and made bigger or smaller from the handle in its corner. Both
     write the settings the builder already has (align, size and width), so
     the panel and the picture always agree. */
  function makePicture(item){
    const fig = item.querySelector("figure.picfig");
    if (!fig || fig.__cv) return;
    fig.__cv = true;
    fig.classList.add("cv-pic");
    const img = fig.querySelector("img");
    if (img) img.draggable = false;
    const grip = document.createElement("span");
    grip.className = "cv-resize";
    grip.title = "Drag to make it bigger or smaller";
    fig.appendChild(grip);

    const page = () => item.getBoundingClientRect();
    grip.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation();
      pick(item.dataset.blockId);
      grip.setPointerCapture(e.pointerId);
      const start = fig.getBoundingClientRect();
      const x0 = e.clientX;
      let pct = 0;
      const move = (ev) => {
        const w = Math.max(60, start.width + (ev.clientX - x0));
        pct = Math.min(100, Math.max(10, Math.round(w / page().width * 100)));
        item.querySelector("section.picture").style.setProperty("--pic-w", pct + "%");
        fig.classList.add("sized");
      };
      const done = () => {
        grip.removeEventListener("pointermove", move);
        if (pct) up({ hubEdit: { id: item.dataset.blockId, field: "picWidth", value: pct + "%" } });
        up({ hubEditDone: { id: item.dataset.blockId } });
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", done, { once: true });
      grip.addEventListener("pointercancel", done, { once: true });
    });

    fig.addEventListener("pointerdown", (e) => {
      if (e.target === grip || e.button !== 0) return;
      e.preventDefault();
      pick(item.dataset.blockId);
      fig.setPointerCapture(e.pointerId);
      const x0 = e.clientX;
      let moved = false, where = "";
      const move = (ev) => {
        const dx = ev.clientX - x0;
        if (!moved && Math.abs(dx) < 6) return;
        moved = true;
        fig.style.transform = "translateX(" + dx + "px)";
        const r = page(), f = fig.getBoundingClientRect();
        const mid = (f.left + f.width / 2 - r.left) / r.width;
        where = mid < 0.36 ? "left" : mid > 0.64 ? "right" : "centre";
        item.dataset.cvWhere = where;
      };
      const done = () => {
        fig.removeEventListener("pointermove", move);
        fig.style.transform = "";
        delete item.dataset.cvWhere;
        if (!moved || !where) return;
        fig.classList.remove("pic-centre", "pic-right");
        if (where !== "left") fig.classList.add("pic-" + where);
        up({ hubEdit: { id: item.dataset.blockId, field: "align", value: where } });
        up({ hubEditDone: { id: item.dataset.blockId } });
      };
      fig.addEventListener("pointermove", move);
      fig.addEventListener("pointerup", done, { once: true });
      fig.addEventListener("pointercancel", done, { once: true });
    });
  }

  /* A + between tasks, and one after the last, asking the builder to add a
     task there. It is a gap in the page rather than a row of its own, so the
     page keeps its shape until it is hovered. */
  function addButton(afterId, beforeId){
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cv-add";
    b.title = "Add a task here";
    b.setAttribute("aria-label", "Add a task here");
    b.textContent = "+";
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      up({ hubAdd: { after: afterId || "", before: beforeId || "" } });
    });
    return b;
  }

  function decorate(){
    document.querySelectorAll(".pg-item").forEach(item => {
      if (!item.dataset.blockId) return;
      const h = item.querySelector(":scope > .pg-h");
      if (h) makeEditable(h, "title");
      const prose = item.querySelector(":scope > section > .prose");
      if (prose) makeEditable(prose, "html");
      makePicture(item);
      /* a + under every task on the page; the first one also gets one above */
      if (!item.__cvAdd){
        item.__cvAdd = true;
        const next = item.nextElementSibling;
        const nextId = next && next.dataset ? next.dataset.blockId || "" : "";
        item.after(addButton(item.dataset.blockId, nextId));
        const prev = item.previousElementSibling;
        if (!prev || !prev.classList.contains("cv-add")) item.before(addButton("", item.dataset.blockId));
      }
    });
    /* A task with no heading still needs somewhere to type one. Paragraphs
       only for now: other kinds keep their titles in the panel until each
       kind is moved across. */
    if (picked){
      const item = Array.from(document.querySelectorAll(".pg-item")).find(x => x.dataset.blockId === picked);
      if (item) item.classList.add("cv-picked");
    }
  }

  document.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    const t = e.target;
    if (t.closest && t.closest(".cv-add")) return;
    /* anything outside a task, other than the lesson's own controls, puts
       the panel away */
    const item = t.closest && t.closest(".pg-item");
    if (item && item.dataset.blockId){ pick(item.dataset.blockId); return; }
    if (t.closest && t.closest("button, a, input, select, textarea, .navbar, .progress, .topbar")) return;
    pick("");
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
    pick("");
  });
  /* The builder picking a task, or putting the panel away, is told down here
     so the outline follows it. */
  window.addEventListener("message", (e) => {
    if (e.source !== window.parent || !e.data) return;
    /* set quietly: telling the builder back what it has just said would
       bounce between the two */
    if (e.data.hubFocus){
      picked = e.data.hubFocus;
      document.querySelectorAll(".pg-item").forEach(x => x.classList.toggle("cv-picked", x.dataset.blockId === picked));
    }
    if (e.data.hubUnpickDown){ picked = ""; document.querySelectorAll(".cv-picked").forEach(x => x.classList.remove("cv-picked")); }
  });

  const start = () => {
    decorate();
    new MutationObserver(() => decorate()).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
