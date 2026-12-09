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
    .canvasedit .rt.cv-rt{position:relative; border:none; background:none; box-shadow:none; border-radius:0; overflow:visible}
    .canvasedit .cv-rt .rt-box{min-height:1.6em; padding:0; background:none; cursor:text}
    .canvasedit .cv-rt .rt-box:focus{outline:1px dashed var(--muted, #888); outline-offset:3px; background:none}
    .canvasedit .cv-rt .rt-bar{position:absolute; bottom:100%; left:-8px; top:auto; z-index:30; margin-bottom:8px;
      width:max-content; max-width:calc(100vw - 24px); background:var(--panel, #fff); border:1px solid var(--line, #ccc);
      border-radius:6px; box-shadow:0 4px 14px rgba(0,0,0,.12)}
    .canvasedit .cv-rt.cv-below .rt-bar{bottom:auto; top:100%; margin:8px 0 0}
    .canvasedit .cv-head .rt-box{font:inherit; font-weight:800; margin:0 0 8px}
    .canvasedit .cv-head .rt-box p{margin:0}
    .canvasedit .cv-tool{font:500 12px/1.2 var(--body, sans-serif); padding:3px 7px; min-height:0; min-width:0;
      border:1px solid var(--text, #222); border-radius:4px; background:var(--panel, #fff); color:var(--text, #222);
      cursor:pointer; box-shadow:none}
    .canvasedit .cv-tool:hover{background:var(--panel-2, #f3f3f3)}
    .canvasedit .cv-tools{display:inline-flex; gap:4px; margin-left:auto; padding-left:8px; opacity:0; transition:opacity .12s}
    .canvasedit .pg-item:hover .cv-tools, .canvasedit .pg-item.cv-picked .cv-tools{opacity:1}
    .canvasedit .cv-tick.on{background:var(--text, #222); color:var(--panel, #fff)}
    .canvasedit .opt{display:flex; align-items:center}
    .canvasedit .opt.cv-right{box-shadow:inset 3px 0 0 var(--mint, #2e9b6a)}
    .canvasedit .cv-more{display:inline-block; margin:8px 0 0}
    .canvasedit .cv-hint{font-size:12px; color:var(--muted, #888); margin:6px 0 0}
    .canvasedit .cv-order .order-item{display:flex; align-items:center; gap:8px; cursor:default}
    .canvasedit .cv-order .txt{flex:1}
    .canvasedit .cv-num{color:var(--muted, #888); min-width:1.6em}
    .canvasedit .pg-item:not(.cv-picked) .cv-more{opacity:.0}
    .canvasedit .pg-item:hover .cv-more{opacity:1}
    .canvasedit .cv-quizq{border:1px solid var(--line, #ddd); border-radius:8px; padding:10px 12px; margin:0 0 10px}
    .canvasedit .cv-quizhead{display:flex; align-items:center; margin:0 0 4px}
    .canvasedit .cv-quiz .qtext{font-weight:700; margin:0 0 8px}
    .canvasedit .cv-quiz .opt{padding:6px 10px}
    .canvasedit .cv-quiz .opt > .cv-text{flex:1}
    .canvasedit .pick-card{position:relative}
    .canvasedit .pick-card .cv-tools{position:absolute; top:6px; right:6px}
    .canvasedit .pick-card.cv-right{box-shadow:0 0 0 2px var(--mint, #2e9b6a)}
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
    /* tuneColours() mirrors a teacher's colours for dark mode as the page is
       drawn, keeping the colour they chose in data-colour-was. Taken as it
       stands, dark red would come back as the pale red shown on a dark page
       and be saved over the real one. */
    copy.querySelectorAll("[data-colour-was]").forEach(n => {
      n.style.color = n.dataset.colourWas;
      n.removeAttribute("data-colour-was");
    });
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

  /* A paragraph becomes the builder's own formatting box, put where the
     paragraph was and dressed as it: the same editor the panel used, so the
     bar has the same buttons and writes the same HTML, and there are not two
     editors to keep in step. Its bar shows only while the paragraph is being
     written in, floating above it rather than pushing the page down.

     A picture pasted in is uploaded by the builder, which is this frame's
     top window and holds the sign-in; it is the same function the panel's
     box calls. */
  function makeRich(prose){
    if (prose.__cv) return;
    makeRichAt(prose, idOf(prose), "html", cleanHtml(prose), { boxClass: "prose", placeholder: "Type here" });
  }
  /* Any rich field drawn on the page: `node` is replaced by the editor,
     which starts from `html` (the lesson's own, never what the page drew
     from it) and sends `field` up as it changes. */
  function makeRichAt(node, id, field, html, o){
    if (node.__cv || typeof window.richText !== "function") return null;
    node.__cv = true;
    const top = window.top;
    const ed = window.richText(html || "", (out) => {
      remember(id, field, out);
      up({ hubEdit: { id, field, value: out } });
    }, {
      barOnFocus: true,
      rows: 1,
      lists: o.lists,
      upload: (top && typeof top.pasteUpload === "function") ? (f, cb) => top.pasteUpload(f, cb) : undefined,
      imageSrc: (imgId) => (typeof pictureSrc === "function") ? pictureSrc({ imgId }) : ""
    });
    ed.classList.add("cv-rt");
    if (o.wrapClass) ed.classList.add(o.wrapClass);
    const box = ed.querySelector(".rt-box");
    if (box){
      if (o.boxClass) box.classList.add(o.boxClass);
      box.dataset.placeholder = o.placeholder || "Type here";
    }
    node.replaceWith(ed);
    /* Above the paragraph unless that would put the bar behind the page's
       own top edge (the progress strip, or the top of the scrolling stage),
       in which case it hangs below instead. Measured each time it opens,
       since the paragraph moves as the page scrolls. */
    const place = () => {
      const bar = ed.querySelector(".rt-bar");
      if (!bar) return;
      let edge = 0;
      for (let n = ed.parentElement; n && n !== document.body; n = n.parentElement){
        const o = getComputedStyle(n).overflowY;
        if (o === "auto" || o === "scroll"){ edge = n.getBoundingClientRect().top; break; }
      }
      /* the lesson's title bar and its progress strip (#tracker) both sit
         over the top of the page */
      document.querySelectorAll("#tracker, header, .topbar").forEach(x => {
        const r = x.getBoundingClientRect();
        if (r.height && r.top < 200) edge = Math.max(edge, r.bottom);
      });
      ed.classList.toggle("cv-below", ed.getBoundingClientRect().top - bar.offsetHeight - 12 < edge);
    };
    ed.addEventListener("focusin", () => requestAnimationFrame(place));
    /* the panel catches up once the paragraph is left, not on every key */
    ed.addEventListener("focusout", (e) => {
      const to = e.relatedTarget;
      if (to && (ed.contains(to) || (to.closest && to.closest(".rt-palette, .rt-menu")))) return;
      up({ hubEditDone: { id } });
    });
    return ed;
  }

  /* ---------- what the lesson really says ----------
     The page shows a task the way a student sees it, which is not always
     what was written: a question is folded onto one line for its heading,
     a list is shuffled. So an editor starts from the lesson itself, the
     copy the preview was drawn from (hub_preview), with anything typed
     here since laid over it, because typing on the page does not reload
     the preview and that copy is not written again until it does. */
  const typed = {};
  function remember(id, field, value){ (typed[id] = typed[id] || {})[field] = value; }
  let cache = null;
  function lessonBlocks(){
    if (cache) return cache;
    cache = new Map();
    let data = null;
    try{ data = JSON.parse(localStorage.getItem("hub_preview") || "null"); }catch(e){}
    (function walk(arr){
      (arr || []).forEach(b => {
        if (!b) return;
        if (b.id) cache.set(b.id, b);
        if (b.blocks) walk(b.blocks);
        if (b.options && b.type === "choice") b.options.forEach(o => walk(o.blocks));
      });
    })(data && data.blocks);
    return cache;
  }
  function blockOf(id){
    const b = lessonBlocks().get(id);
    if (!b) return null;
    return Object.assign(JSON.parse(JSON.stringify(b)), typed[id] || {});
  }

  /* Which field a task's heading on the page is. A question-like task puts
     its question there; most others their own title. A prompt holding a code
     box is left to the panel: the page draws the code apart from the words,
     and writing back only the words would lose it. */
  const PROMPT_HEAD = ["mc", "short", "order", "blanks", "pick"];
  function headField(b){
    if (!b) return "";
    if (PROMPT_HEAD.indexOf(b.type) >= 0) return /<pre[\s>]/i.test(b.prompt || "") ? "" : "prompt";
    return "title";
  }

  /* A small control drawn on the page for the teacher, never for a class. */
  function tool(cls, text, title, run){
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cv-tool " + cls;
    b.textContent = text;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.addEventListener("mousedown", (e) => e.stopPropagation());
    b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); run(); });
    return b;
  }
  /* A change to a list redraws the page, as a new option or a removed one
     changes what is on it; typing in a line does not. */
  function sendList(id, field, list, extra){
    remember(id, field, list);
    up({ hubEdit: { id, field, value: list } });
    if (extra) Object.keys(extra).forEach(k => { remember(id, k, extra[k]); up({ hubEdit: { id, field: k, value: extra[k] } }); });
    up({ hubEditDone: { id, reload: true } });
  }

  /* One line of a list typed into where it sits. Enter is a new line inside
     it, as everywhere else on the page; the words are kept as HTML because
     an option can hold a picture as well. */
  function lineEditable(node, id, field, list, k){
    node.contentEditable = "true";
    node.classList.add("cv-text");
    node.dataset.cvEmpty = "Type here";
    node.addEventListener("click", (e) => e.preventDefault());   // not the radio behind it
    node.addEventListener("input", () => {
      list[k] = cleanHtml(node);
      remember(id, field, list);
      up({ hubEdit: { id, field: field + "." + k, value: list[k] } });
    });
    node.addEventListener("blur", () => up({ hubEditDone: { id } }));
  }

  /* Multiple choice: the options are typed into, the tick marks the right
     one, and options are added and taken away here. */
  function decorateMC(item, b){
    const opts = item.querySelector(".opts");
    if (!opts || opts.__cv) return;
    opts.__cv = true;
    const list = (b.options || []).slice();
    const right = Number(b.answer);
    Array.from(opts.querySelectorAll(":scope > .opt")).forEach((lab, k) => {
      lab.classList.toggle("cv-right", k === right);
      const words = lab.querySelector(":scope > span");
      if (words) lineEditable(words, b.id, "options", list, k);
      const tools = document.createElement("span");
      tools.className = "cv-tools";
      tools.appendChild(tool("cv-tick" + (k === right ? " on" : ""), "✓",
        k === right ? "The right answer" : "Make this the right answer",
        () => sendList(b.id, "options", list, { answer: k })));
      tools.appendChild(tool("cv-del", "✕", "Remove this option", () => {
        list.splice(k, 1);
        /* the right answer keeps pointing at the same option */
        let ans = right;
        if (k < right) ans = right - 1;
        else if (k === right) ans = 0;
        sendList(b.id, "options", list, { answer: Math.max(0, Math.min(ans, list.length - 1)) });
      }));
      lab.appendChild(tools);
    });
    opts.after(tool("cv-more", "+ Add an option", "Add an option", () => {
      /* with words in it: an empty option is left out of the compiled
         lesson, so it would never reach the page to be typed into */
      list.push("Option " + (list.length + 1));
      sendList(b.id, "options", list);
    }));
  }

  /* Put in order: a student gets the list shuffled, but it is written in
     the right order, so that is how it is shown to edit. */
  function decorateOrder(item, b){
    const holder = item.querySelector(".order-list");
    if (!holder || holder.__cv) return;
    holder.__cv = true;
    const list = (b.items || []).slice();
    holder.innerHTML = "";
    holder.classList.add("cv-order");
    list.forEach((text, k) => {
      const row = document.createElement("div");
      row.className = "order-item";
      const num = document.createElement("span");
      num.className = "cv-num";
      num.textContent = (k + 1) + ".";
      row.appendChild(num);
      const words = document.createElement("span");
      words.className = "txt";
      words.innerHTML = text;
      lineEditable(words, b.id, "items", list, k);
      row.appendChild(words);
      const tools = document.createElement("span");
      tools.className = "cv-tools";
      if (k > 0) tools.appendChild(tool("cv-up", "↑", "Move up", () => {
        [list[k - 1], list[k]] = [list[k], list[k - 1]]; sendList(b.id, "items", list);
      }));
      if (k < list.length - 1) tools.appendChild(tool("cv-down", "↓", "Move down", () => {
        [list[k + 1], list[k]] = [list[k], list[k + 1]]; sendList(b.id, "items", list);
      }));
      tools.appendChild(tool("cv-del", "✕", "Remove this item", () => {
        list.splice(k, 1); sendList(b.id, "items", list);
      }));
      row.appendChild(tools);
      holder.appendChild(row);
    });
    const note = document.createElement("p");
    note.className = "cv-hint";
    note.textContent = "Written in the right order. Students see it shuffled.";
    holder.after(note);
    note.after(tool("cv-more", "+ Add an item", "Add an item", () => {
      list.push("Item " + (list.length + 1)); sendList(b.id, "items", list);
    }));
  }

  /* Pick one: each card's words are typed on the card; its picture and
     the words a screen reader says for it stay in the panel, where the
     picture is uploaded. Cards are added and taken away here. */
  function decoratePick(item, b){
    const grid = item.querySelector(".pick-grid");
    if (!grid || grid.__cv) return;
    grid.__cv = true;
    const list = JSON.parse(JSON.stringify(b.options || []));
    const right = Number(b.answer);
    Array.from(grid.querySelectorAll(":scope > .pick-card")).forEach((card, k) => {
      card.classList.toggle("cv-right", k === right);
      const foot = card.querySelector(".pick-foot");
      let words = card.querySelector(".pick-words");
      if (!words && foot){
        words = document.createElement("span");
        words.className = "pick-words";
        foot.appendChild(words);
      }
      if (words){
        words.contentEditable = "true";
        words.classList.add("cv-text");
        words.dataset.cvEmpty = "Words on the card";
        words.addEventListener("click", (e) => e.preventDefault());
        words.addEventListener("input", () => {
          list[k] = Object.assign({}, list[k], { text: words.innerText.replace(/\n+$/, "") });
          remember(b.id, "options", list);
          up({ hubEdit: { id: b.id, field: "options", value: list } });
        });
        words.addEventListener("blur", () => up({ hubEditDone: { id: b.id } }));
      }
      const tools = document.createElement("span");
      tools.className = "cv-tools";
      tools.appendChild(tool("cv-tick" + (k === right ? " on" : ""), "✓",
        k === right ? "The right answer" : "Make this the right answer",
        () => sendList(b.id, "options", list, { answer: k })));
      tools.appendChild(tool("cv-del", "✕", "Remove this card", () => {
        list.splice(k, 1);
        let ans = right;
        if (k < right) ans = right - 1; else if (k === right) ans = 0;
        sendList(b.id, "options", list, { answer: Math.max(0, Math.min(ans, list.length - 1)) });
      }));
      card.appendChild(tools);
    });
    grid.after(tool("cv-more", "+ Add a card", "Add a card", () => {
      list.push({ text: "Card " + (list.length + 1) });
      sendList(b.id, "options", list);
    }));
  }

  /* Fill the gaps: the sentence is written on the page in the formatting
     box, answers in double brackets, exactly as the panel had it. What is
     saved keeps every answer inside [[ ]] as plain words, never HTML: the
     marking reads them out of the brackets and compares them as typed (the
     long note on EDITORS.blanks in author-editors.js has why). */
  function decorateBlanks(item, b){
    const box = item.querySelector(".blanks");
    /* Once per task, marked on the task. The editor that replaces the
       sentence keeps the blanks class for its look, so a mark on the box
       let every pass find it as a new sentence and wrap it again, without
       end: it took the tab down. */
    if (!box || item.__cvBlanks) return;
    item.__cvBlanks = true;
    const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const raw = String(b.text || "");
    const shown = b.rich
      ? raw.replace(/\[\[(.*?)\]\]/g, (_, g) => "[[" + esc(g) + "]]")
      : esc(raw).replace(/\r?\n/g, "<br>");
    const ed = makeRichAt(box, b.id, "__blanks", shown, { boxClass: "blanks", placeholder: "The [[cat]] sat on the [[mat]]." });
    if (!ed) return;
    /* makeRichAt sends the HTML as it is; a sentence needs its brackets
       flattened first, so this box sends its own */
    const area = ed.querySelector(".rt-box");
    area.addEventListener("input", () => {
      const holder = document.createElement("div");
      const text = cleanHtml(area).replace(/\[\[([\s\S]*?)\]\]/g, (_, g) => {
        holder.innerHTML = g.replace(/<br\s*\/?>/gi, " ");
        return "[[" + holder.textContent.replace(/\s+/g, " ").trim() + "]]";
      });
      remember(b.id, "text", text);
      up({ hubEdit: { id: b.id, field: "text", value: text } });
      up({ hubEdit: { id: b.id, field: "rich", value: true } });
    });
    const note = document.createElement("p");
    note.className = "cv-hint";
    note.textContent = "Put each answer in double brackets: [[like this]]. Students get a dropdown there.";
    ed.after(note);
  }

  /* A quiz shows a student one question at a time. To write it, every
     question is laid out at once: its words in a formatting box, its
     options with a tick for each right one (a question can have more than
     one), and questions added and taken away. Hints and the pass mark stay
     in the panel. */
  function decorateQuiz(item, b){
    const section = item.querySelector(":scope > section");
    if (!section || section.__cv) return;
    section.__cv = true;
    const qs = JSON.parse(JSON.stringify(b.questions || []));
    const send = (reload) => {
      remember(b.id, "questions", qs);
      up({ hubEdit: { id: b.id, field: "questions", value: qs } });
      if (reload) up({ hubEditDone: { id: b.id, reload: true } });
    };
    const rights = (q) => Array.isArray(q.answers) ? q.answers.slice()
      : (q.answer === undefined || q.answer === null ? [] : [Number(q.answer)]);
    section.innerHTML = "";
    section.classList.add("cv-quiz");
    qs.forEach((q, qi) => {
      const card = document.createElement("div");
      card.className = "cv-quizq";
      const top = document.createElement("div");
      top.className = "cv-quizhead";
      const num = document.createElement("span");
      num.className = "cv-num";
      num.textContent = "Question " + (qi + 1);
      top.appendChild(num);
      const qtools = document.createElement("span");
      qtools.className = "cv-tools";
      qtools.appendChild(tool("cv-del", "✕", "Remove this question", () => { qs.splice(qi, 1); send(true); }));
      top.appendChild(qtools);
      card.appendChild(top);

      const ask = document.createElement("div");
      card.appendChild(ask);
      section.appendChild(card);
      const ed = makeRichAt(ask, b.id, "__quiz", q.q || "", { boxClass: "qtext", lists: false, placeholder: "Type the question" });
      if (ed){
        ed.querySelector(".rt-box").addEventListener("input", (e) => {
          q.q = cleanHtml(e.currentTarget);
          send(false);
        });
      }

      const opts = document.createElement("div");
      opts.className = "opts";
      const right = rights(q);
      (q.options || []).forEach((text, k) => {
        const row = document.createElement("div");
        row.className = "opt" + (right.indexOf(k) >= 0 ? " cv-right" : "");
        const words = document.createElement("span");
        words.innerHTML = text;
        words.contentEditable = "true";
        words.classList.add("cv-text");
        words.dataset.cvEmpty = "Type an option";
        words.addEventListener("input", () => { q.options[k] = cleanHtml(words); send(false); });
        words.addEventListener("blur", () => up({ hubEditDone: { id: b.id } }));
        row.appendChild(words);
        const tools = document.createElement("span");
        tools.className = "cv-tools";
        const on = right.indexOf(k) >= 0;
        tools.appendChild(tool("cv-tick" + (on ? " on" : ""), "✓",
          on ? "A right answer: press to unmark it" : "Mark as a right answer", () => {
            let now = rights(q);
            /* never none: like the panel, the last right answer stays */
            if (on && now.length <= 1) return;
            now = on ? now.filter(x => x !== k) : now.concat(k).sort((x, y) => x - y);
            q.answers = now; delete q.answer;
            send(true);
          }));
        tools.appendChild(tool("cv-del", "✕", "Remove this option", () => {
          q.options.splice(k, 1);
          q.answers = rights(q).filter(x => x !== k).map(x => x > k ? x - 1 : x);
          if (!q.answers.length) q.answers = [0];
          delete q.answer;
          send(true);
        }));
        row.appendChild(tools);
        opts.appendChild(row);
      });
      card.appendChild(opts);
      card.appendChild(tool("cv-more", "+ Add an option", "Add an option", () => {
        q.options = (q.options || []).concat("Option " + ((q.options || []).length + 1));
        send(true);
      }));
    });
    section.appendChild(tool("cv-more", "+ Add a question", "Add a question", () => {
      qs.push({ q: "", options: ["Option 1", "Option 2"], answers: [0] });
      send(true);
    }));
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
      const b = blockOf(item.dataset.blockId);
      let h = item.querySelector(":scope > .pg-h");
      const head = headField(b);
      /* No question written yet draws no heading, and then there would be
         nowhere on the page to write one. */
      /* once per task: after the first pass the heading is an editor and
         no longer a .pg-h, and asking again made a second one */
      const firstPass = !item.__cvHead;
      item.__cvHead = true;
      if (!h && head === "prompt" && firstPass){
        h = document.createElement("h3");
        h.className = "pg-h";
        item.prepend(h);
      }
      if (h && !h.__cv && firstPass){
        if (b && b.type === "text") makeEditable(h, "title");
        else if (head === "prompt"){
          makeRichAt(h, b.id, "prompt", b.prompt || "",
            { wrapClass: "cv-head", boxClass: "pg-h", lists: false, placeholder: "Type the question" });
        }
        else if (head === "title" && b) makeEditable(h, "title");
      }
      if (b && b.type === "mc") decorateMC(item, b);
      if (b && b.type === "order") decorateOrder(item, b);
      if (b && b.type === "pick") decoratePick(item, b);
      if (b && b.type === "blanks") decorateBlanks(item, b);
      if (b && b.type === "quiz") decorateQuiz(item, b);
      const prose = item.querySelector(":scope > section > .prose:not(.rt-box)");
      if (prose) makeRich(prose);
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
