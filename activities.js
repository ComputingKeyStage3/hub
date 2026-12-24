/* Activities made here so a lesson does not have to send a class to another
   website for them:

     sort        Sort into groups: cards dragged, or tapped, into boxes
     algo        Search and sort: a linear search, a binary search or a
                 bubble sort, watched or carried out by hand
     eliminate   Eliminate: get rid of every word that does not fit a clue
     routes      Find the routes: every way from A to B across a map
     codebreak   Code breaker: numbers, or binary, standing for letters
     imagelab    One picture at any resolution and colour depth, with the sum
                 for its file size

   Each is window.rName(b, ctx) returning { section, get, set, done }, the
   same as the tasks in tasks-extra.js and games.js. What is saved is a few
   words and numbers, never a picture.

   ctx.noCheck is true when the answers are on the teacher's slides: nothing
   here may then say whether an answer is right. */
(function(){
  "use strict";

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const btn = (cls, text) => { const n = make("button", cls, text); n.type = "button"; return n; };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const changed = (ctx) => { if (ctx && ctx.changed) ctx.changed(); };
  const clampInt = (n, lo, hi, d) => {
    const v = parseInt(n, 10);
    return isNaN(v) ? d : Math.max(lo, Math.min(hi, v));
  };
  const commas = (n) => Math.round(n).toLocaleString("en-GB");
  const plural = (n, one, many) => n + " " + (n === 1 ? one : (many || one + "s"));
  /* Settings, Reduce animation. The machines all report reduced motion, so
     that is not what is asked; see motion.js. */
  const still = () => !!(window.hubMotion && window.hubMotion.off && window.hubMotion.off());
  const GLIDE = { duration: 260, easing: "cubic-bezier(.2,.8,.3,1)" };
  /* el.animate() and never a CSS transition: the blanket reduced motion rule
     in style.css stops transitions on every machine in school. */
  function glide(node, frames, opts){
    if (!node || !node.animate || still()) return Promise.resolve();
    const a = node.animate(frames, Object.assign({}, GLIDE, opts || {}));
    return a.finished.catch(() => {});
  }
  const shake = (node) => glide(node, [{ transform: "none" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" },
                                       { transform: "translateX(-3px)" }, { transform: "none" }], { duration: 320 });
  const pop = (node) => glide(node, [{ transform: "scale(.9)" }, { transform: "scale(1.06)" }, { transform: "none" }], { duration: 280 });

  /* The same shuffle every time a task is opened, from its id, so a student
     coming back finds the cards where they were. */
  function dealt(n, seed){
    let h = 2166136261;
    String(seed || "").split("").forEach(c => { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); });
    const next = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--){ const j = Math.floor(next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function shuffled(list){
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- moving a card or a word ----------
     Dragged, or tapped and then the place tapped: a finger on an iPad slips,
     and a card dropped half way across the screen is easily lost. Pointer
     events and not the browser's own drag, which does nothing on a touch
     screen.

       root    holds everything that moves and everywhere it can go
       chip    selector for what is picked up
       place   selector for where it can go
       move    (chip, place, from) makes the move and redraws; from is where
               the chip was on screen, for sliding it from there
       tap     (chip) optional: return true if a tap means something else  */
  function carry(root, opts){
    let held = null, lift = null, dragEnded = -1000;
    const hold = (chip) => {
      if (held) held.classList.remove("ac-held");
      held = chip;
      if (held) held.classList.add("ac-held");
      root.classList.toggle("ac-holding", !!held);
    };
    const placeAt = (x, y) => {
      const under = document.elementFromPoint(x, y);
      const p = under && under.closest(opts.place);
      return p && root.contains(p) ? p : null;
    };
    function light(p){
      root.querySelectorAll(".ac-over").forEach(n => n.classList.remove("ac-over"));
      if (p) p.classList.add("ac-over");
    }
    /* On a phone the place a card goes can be off the bottom of the screen
       while the card is in hand, so the page follows it to the edge. */
    function scrollerOf(n){
      for (n = n.parentElement; n; n = n.parentElement){
        const o = getComputedStyle(n).overflowY;
        if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight) return n;
      }
      return document.scrollingElement;
    }
    function nudge(){
      if (!lift || !lift.ghost) return;
      const page = lift.scroller === document.scrollingElement;
      const edge = page ? { top: 0, bottom: innerHeight } : lift.scroller.getBoundingClientRect();
      const by = lift.y < edge.top + 70 ? -8 : lift.y > edge.bottom - 70 ? 8 : 0;
      if (by){ lift.scroller.scrollBy(0, by); light(placeAt(lift.x, lift.y)); }
      requestAnimationFrame(nudge);
    }
    function follow(e){
      if (!lift || e.pointerId !== lift.pointer) return;
      lift.x = e.clientX; lift.y = e.clientY;
      const dx = lift.x - lift.startX, dy = lift.y - lift.startY;
      if (!lift.ghost){
        if (Math.hypot(dx, dy) < 6) return;       // a press that wanders is still a press
        hold(null);
        const g = lift.chip.cloneNode(true);
        g.classList.add("ac-ghost");
        g.removeAttribute("id");
        Object.assign(g.style, { left: lift.at.left + "px", top: lift.at.top + "px", width: lift.at.width + "px", height: lift.at.height + "px" });
        document.body.appendChild(g);
        lift.ghost = g;
        lift.chip.classList.add("ac-lifted");
        requestAnimationFrame(nudge);
      }
      lift.ghost.style.left = lift.at.left + dx + "px";
      lift.ghost.style.top = lift.at.top + dy + "px";
      light(placeAt(lift.x, lift.y));
    }
    function letGo(e){
      if (!lift || e.pointerId !== lift.pointer) return;
      const was = lift;
      lift = null;
      document.removeEventListener("pointermove", follow);
      document.removeEventListener("pointerup", letGo);
      document.removeEventListener("pointercancel", letGo);
      light(null);
      if (!was.ghost) return;                     // a tap: the click that follows deals with it
      dragEnded = e.timeStamp;
      const from = was.ghost.getBoundingClientRect();
      const place = e.type === "pointercancel" ? null : placeAt(was.x, was.y);
      was.ghost.remove();
      was.chip.classList.remove("ac-lifted");
      if (place) opts.move(was.chip, place, from);
      else glide(was.chip, [{ transform: "translate(" + (from.left - was.at.left) + "px," + (from.top - was.at.top) + "px)" }, { transform: "none" }]);
    }
    root.addEventListener("pointerdown", (e) => {
      if (e.button || lift) return;
      const chip = e.target.closest && e.target.closest(opts.chip);
      if (!chip || !root.contains(chip) || chip.disabled) return;
      lift = { pointer: e.pointerId, chip, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY,
               at: chip.getBoundingClientRect(), scroller: scrollerOf(root), ghost: null };
      document.addEventListener("pointermove", follow);
      document.addEventListener("pointerup", letGo);
      document.addEventListener("pointercancel", letGo);
    });
    root.addEventListener("click", (e) => {
      /* The click a browser sends after a drag is not a tap. It carries the
         moment the button came up, which tells it from a quick tap after. */
      if (e.detail && Math.abs(e.timeStamp - dragEnded) < 40) return;
      const chip = e.target.closest(opts.chip), place = e.target.closest(opts.place);
      if (held){
        const was = held;
        hold(null);
        if (chip === was) return;
        if (place && !place.contains(was)){ opts.move(was, place, was.getBoundingClientRect()); return; }
        if (chip) hold(chip);
        return;
      }
      if (chip && !(opts.tap && opts.tap(chip))) hold(chip);
    });
    /* a place is not a button, so it is reached by Tab and pressed by Enter */
    root.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const place = e.target.matches && e.target.matches(opts.place) ? e.target : null;
      if (!place || !held) return;
      e.preventDefault();
      const was = held;
      hold(null);
      opts.move(was, place, was.getBoundingClientRect());
    });
    return { drop: () => hold(null) };
  }
  /* Redraws, then slides everything that ended up somewhere else from where
     it was. keyOf names a chip the same way before and after. */
  function slideTo(root, selector, change, movedKey, from){
    const was = {};
    root.querySelectorAll(selector).forEach(n => { was[n.dataset.key] = n.getBoundingClientRect(); });
    if (movedKey !== undefined && from) was[movedKey] = from;
    change();
    root.querySelectorAll(selector).forEach(n => {
      const old = was[n.dataset.key];
      if (!old) return;
      const now = n.getBoundingClientRect(), dx = old.left - now.left, dy = old.top - now.top;
      if (dx || dy) glide(n, [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }]);
    });
  }
  window.carryKit = { carry, slideTo, shake, pop, dealt };

  /* ===================================================================
     SORT INTO GROUPS
     { type:"sort", title, task, groups:["Internal","External"],
       cards:[{ text, group:0, hint, imgId, url }] }
     group is the place in groups the card belongs, or a list of places for
     a card that fits more than one. A card with none is never marked, and
     with none on any card there is nothing to check.
     =================================================================== */
  const cardFits = (card, g) => {
    const want = [].concat(card && card.group !== undefined && card.group !== null ? card.group : []).map(Number);
    return want.length ? want.indexOf(Number(g)) >= 0 : null;
  };
  /* The one place a sort is marked: the page, the progress tab and the mark
     book all come here. */
  window.sortMarks = function(b, v){
    const put = (v && v.placed) || {};
    let got = 0, max = 0;
    ((b && b.cards) || []).forEach((c, i) => {
      if (cardFits(c, 0) === null) return;
      max++;
      if (put[i] !== undefined && cardFits(c, put[i])) got++;
    });
    return { got, max };
  };
  /* Each card as answerChip in lesson.html wants it: what it said, and where
     it belonged. */
  window.sortReview = function(b, v){
    const put = (v && v.placed) || {};
    const name = (g) => { const x = (b.groups || [])[Number(g)]; return String(x && typeof x === "object" ? x.name || "" : x || ""); };
    return (b.cards || []).map((c, i) => ({ card: c.text || c.alt || "Picture " + (i + 1), given: put[i] === undefined ? "(blank)" : name(put[i]),
      ok: put[i] !== undefined && cardFits(c, put[i]) === true, expected: name([].concat(c.group)[0]), fits: cardFits(c, 0) }))
      .filter(x => x.fits !== null);
  };
  window.rSort = function(b, ctx){
    const groups = (b.groups || []).map(g => String(g && typeof g === "object" ? g.name || "" : g || ""));
    const cards = b.cards || [];
    const s = make("section", "sorttask");
    if (!groups.length || !cards.length){
      s.appendChild(make("p", "hint", "This task has no groups or cards yet."));
      return { section: s, get: () => null, set: () => {}, done: () => true };
    }
    const order = dealt(cards.length, b.id);
    let placed = {}, right = false, verdict = {};
    s.appendChild(make("p", "ac-how", "Drag each card into its group, or tap a card and then tap the group."));
    const tray = make("div", "so-tray");
    tray.dataset.place = "tray";
    tray.setAttribute("aria-label", "Cards still to sort");
    s.appendChild(tray);
    const grid = make("div", "so-groups");
    grid.style.setProperty("--so-n", Math.min(groups.length, 4));
    const boxes = groups.map((name, g) => {
      const box = make("div", "so-group");
      box.dataset.place = String(g);
      box.tabIndex = 0;
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", name);
      box.appendChild(make("h4", "so-name", name));
      const inside = make("div", "so-cards");
      box.appendChild(inside);
      grid.appendChild(box);
      return inside;
    });
    s.appendChild(grid);
    const row = make("div", "row ac-row");
    const check = btn("btn-primary", "Check my groups");
    const marks = window.sortMarks(b, null).max > 0 && !(ctx && (ctx.noCheck || ctx.assessment));
    const msg = make("p", "ac-msg");
    msg.setAttribute("role", "status");
    if (marks) row.appendChild(check);
    row.appendChild(msg);
    s.appendChild(row);

    function chip(i){
      const c = cards[i], n = btn("so-card");
      n.dataset.key = String(i);
      const src = c.imgId || c.url ? (typeof window.pictureSrc === "function" ? window.pictureSrc(c) : c.url || "") : "";
      if (src){ const img = make("img", "so-pic"); img.src = src; img.alt = c.text ? "" : (c.alt || "Picture"); img.draggable = false; n.appendChild(img); }
      if (c.text) n.appendChild(make("span", "", c.text));
      if (verdict[i]) n.dataset.verdict = verdict[i];
      return n;
    }
    function draw(){
      tray.innerHTML = "";
      boxes.forEach(x => { x.innerHTML = ""; });
      order.forEach(i => { if (placed[i] === undefined) tray.appendChild(chip(i)); });
      cards.forEach((_, i) => { if (placed[i] !== undefined && boxes[placed[i]]) boxes[placed[i]].appendChild(chip(i)); });
      if (!tray.children.length) tray.appendChild(make("span", "hint", "Every card is in a group."));
    }
    const say = () => {
      const n = Object.keys(placed).length;
      msg.textContent = n && n < cards.length ? n + " of " + cards.length + " sorted." : "";
    };
    carry(s, { chip: ".so-card", place: "[data-place]", move: (card, place, from) => {
      const i = Number(card.dataset.key), to = place.dataset.place;
      if (to === "tray" ? placed[i] === undefined : placed[i] === Number(to)) return;
      slideTo(s, ".so-card", () => {
        if (to === "tray") delete placed[i]; else placed[i] = Number(to);
        verdict = {}; right = false;
        draw();
      }, String(i), from);
      say();
      changed(ctx);
    } });
    check.addEventListener("click", () => {
      const m = window.sortMarks(b, { placed });
      verdict = {};
      let hint = "";
      cards.forEach((c, i) => {
        if (placed[i] === undefined || cardFits(c, 0) === null) return;
        const ok = cardFits(c, placed[i]);
        verdict[i] = ok ? "yes" : "no";
        if (!ok && !hint && c.hint) hint = " " + (c.text ? c.text + ": " : "") + c.hint;
      });
      right = m.got === m.max;
      draw();
      s.querySelectorAll('.so-card[data-verdict="no"]').forEach(shake);
      if (right) s.querySelectorAll('.so-card[data-verdict="yes"]').forEach(pop);
      const left = Object.keys(placed).length < cards.length;
      msg.textContent = right ? "All " + m.max + " in the right group."
        : m.got + " of " + m.max + " in the right group." + (left ? " Some cards still need a group." : " Move the red ones and check again.") + hint;
      /* a cover lesson wants to know it was checked, and after two different
         wrong goes may let them carry on */
      if (ctx && ctx.pressed) ctx.pressed();
      if (ctx && ctx.tried && !right && ctx.tried(JSON.stringify(placed)) >= 2 && (!ctx.carryOn || ctx.carryOn()))
        msg.textContent += " You can carry on.";
      changed(ctx);
    });
    draw();
    return {
      section: s,
      get: () => Object.keys(placed).length ? { placed: Object.assign({}, placed), done: right } : null,
      set: (v) => {
        if (!v || !v.placed) return;
        placed = {};
        Object.keys(v.placed).forEach(i => {
          const g = Number(v.placed[i]);
          if (cards[i] && g >= 0 && g < groups.length) placed[i] = g;
        });
        right = !!v.done; verdict = {};
        draw(); say();
      },
      /* no Check to press, so having sorted them all is all there is */
      done: () => marks ? right : Object.keys(placed).length >= cards.length
    };
  };

  /* ===================================================================
     ELIMINATE
     { type:"eliminate", title, task, choices:5, words:[{ word, clue }] }
     A clue and a set of words: click every word that is wrong until only the
     right one is left. Three stars a clue, one lost for each time the right
     word is thrown away. The wrong words are the list's own other words.
     =================================================================== */
  const STAR = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M12 3l2.7 5.7 6.2.8-4.6 4.3 1.2 6.2-5.5-3-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z"/></svg>';
  window.rEliminate = function(b, ctx){
    const words = (b.words || []).filter(w => w && String(w.word || "").trim() && String(w.clue || "").trim());
    const s = make("section", "elim");
    if (words.length < 3){
      s.appendChild(make("p", "hint", "This game needs at least three words, each with a clue."));
      return { section: s, get: () => null, set: () => {}, done: () => true };
    }
    const howMany = Math.min(words.length, clampInt(b.choices, 3, 6, 5));
    let order = [], at = 0, stars = [], best = 0, rounds = 0, played = 0;
    let slips = 0, gone = 0, cleared = false;

    const head = make("div", "el-head");
    const where = make("span", "el-where"), tally = make("span", "el-tally");
    head.appendChild(where); head.appendChild(tally);
    s.appendChild(head);
    const clue = make("p", "el-clue");
    s.appendChild(clue);
    const field = make("div", "el-words");
    s.appendChild(field);
    const msg = make("p", "ac-msg el-msg");
    msg.setAttribute("role", "status");
    const next = btn("btn-primary", "Next clue");
    const foot = make("div", "row ac-row");
    foot.appendChild(next); foot.appendChild(msg);
    s.appendChild(foot);

    const total = () => stars.reduce((n, x) => n + x, 0);
    const starRow = (n, of) => {
      const r = make("span", "el-stars");
      r.setAttribute("aria-label", plural(n, "star") + " out of " + of);
      for (let i = 0; i < of; i++){ const x = make("span", i < n ? "on" : ""); x.innerHTML = STAR; r.appendChild(x); }
      return r;
    };
    function deal(){
      order = shuffled(words.map((_, i) => i));
      at = 0; stars = [];
      ask();
    }
    function ask(){
      slips = 0; gone = 0; cleared = false;
      const w = words[order[at]];
      where.textContent = "Clue " + (at + 1) + " of " + words.length;
      tally.innerHTML = "";
      const t = make("span", "el-star-count"); t.innerHTML = STAR;
      t.appendChild(document.createTextNode(" " + total()));
      tally.appendChild(t);
      clue.textContent = w.clue;
      msg.textContent = "Click every word that is wrong.";
      next.hidden = true;
      field.innerHTML = "";
      const others = shuffled(words.map((_, i) => i).filter(i => i !== order[at] && words[i].word !== w.word)).slice(0, howMany - 1);
      shuffled(others.concat([order[at]])).forEach(i => {
        const n = btn("el-word", words[i].word);
        n.addEventListener("click", () => press(n, i === order[at]));
        field.appendChild(n);
      });
      if (!still()) Array.from(field.children).forEach((n, k) => glide(n, [{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { delay: k * 45, fill: "backwards" }));
    }
    function press(n, isRight){
      if (cleared || n.classList.contains("gone")) return;
      if (isRight){
        slips++;
        shake(n);
        n.classList.add("el-fits");
        msg.textContent = "Keep that one. It fits the clue. Get rid of the others.";
        return;
      }
      gone++;
      n.classList.add("gone");
      n.disabled = true;
      glide(n, [{ transform: "none", opacity: 1 }, { transform: "translateY(26px) rotate(8deg)", opacity: 0 }], { duration: 300 });
      const left = field.children.length - 1 - gone;
      if (left > 0){ msg.textContent = left + " more to get rid of."; return; }
      cleared = true;
      const got = Math.max(1, 3 - slips);
      stars[at] = got;
      played++;
      const keep = Array.from(field.children).find(x => !x.classList.contains("gone"));
      if (keep){ keep.classList.add("el-won"); pop(keep); }
      msg.textContent = "Yes, it is " + words[order[at]].word + ". ";
      msg.appendChild(starRow(got, 3));
      next.textContent = at < words.length - 1 ? "Next clue" : "See my stars";
      next.hidden = false;
      next.focus({ preventScroll: true });
      if (at === words.length - 1){ rounds++; best = Math.max(best, total()); }
      changed(ctx);
    }
    next.addEventListener("click", () => {
      if (at < words.length - 1){ at++; ask(); return; }
      where.textContent = "Finished";
      clue.textContent = "You won " + total() + " of " + words.length * 3 + " stars.";
      field.innerHTML = "";
      field.appendChild(starRow(Math.round(total() / words.length), 3));
      msg.textContent = total() >= best ? "That is your best score so far." : "Your best is " + best + ". Play again to beat it.";
      next.hidden = true;
      const again = btn("btn-primary", "Play again");
      again.addEventListener("click", () => { again.remove(); deal(); });
      foot.insertBefore(again, msg);
    });
    deal();
    return {
      section: s,
      get: () => played ? { played, rounds, best, stars: total() } : null,
      set: (v) => {
        if (!v) return;
        played = clampInt(v.played, 0, 1e6, 0); rounds = clampInt(v.rounds, 0, 1e6, 0); best = clampInt(v.best, 0, 1e6, 0);
      },
      done: () => rounds > 0 || played >= Math.min(5, words.length)
    };
  };

  /* ===================================================================
     CODE BREAKER
     { type:"codebreak", title, task, code:[[20,8,5],[1,18,5]],
       show:"number"|"binary", bits:5, key:true }
     Every number is a letter, 1 for A to 26 for Z, one list a word. The
     builder takes the message in words and saves only the numbers, which are
     the puzzle anyway. In binary each number is shown as bits, so it is
     worked out before it can be looked up.
     =================================================================== */
  const letterOf = (n) => n >= 1 && n <= 26 ? String.fromCharCode(64 + n) : "";
  window.rCodeBreak = function(b, ctx){
    const code = (b.code || []).map(w => (Array.isArray(w) ? w : []).map(Number).filter(n => n >= 1 && n <= 26)).filter(w => w.length);
    const s = make("section", "codebreak");
    if (!code.length){
      s.appendChild(make("p", "hint", "This task has no message yet."));
      return { section: s, get: () => null, set: () => {}, done: () => true };
    }
    const inBinary = b.show === "binary";
    const bits = clampInt(b.bits, 5, 8, 5);
    const flat = code.reduce((a, w) => a.concat(w), []);
    if (b.key !== false){
      const key = make("div", "cb-key");
      key.setAttribute("aria-label", "The key: A is 1, B is 2, and so on to Z, which is 26");
      for (let n = 1; n <= 26; n++){
        const k = make("span", "cb-pair");
        k.appendChild(make("b", "", letterOf(n))); k.appendChild(make("span", "", String(n)));
        key.appendChild(k);
      }
      s.appendChild(key);
    }
    const board = make("div", "cb-board" + (inBinary ? " cb-bin" : ""));
    const inputs = [];
    code.forEach((w, wi) => {
      const word = make("div", "cb-word");
      w.forEach((n, li) => {
        const tile = make("label", "cb-tile");
        tile.appendChild(make("span", "cb-num", inBinary ? n.toString(2).padStart(bits, "0") : String(n)));
        const inp = make("input", "cb-in");
        inp.type = "text"; inp.maxLength = 1; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "characters");
        inp.setAttribute("aria-label", "Word " + (wi + 1) + ", letter " + (li + 1) + ", code " + n);
        const mine = inputs.length;
        inp.addEventListener("input", () => {
          /* the last letter typed wins, so typing over one replaces it */
          inp.value = inp.value.replace(/[^a-z]/gi, "").slice(-1).toUpperCase();
          tile.dataset.verdict = "";
          if (inp.value && inputs[mine + 1]) inputs[mine + 1].focus();
          say(); changed(ctx);
        });
        inp.addEventListener("focus", () => inp.select());
        inp.addEventListener("keydown", (e) => {
          const go = (k) => { if (inputs[k]){ e.preventDefault(); inputs[k].focus(); } };
          if (e.key === "Backspace" && !inp.value) go(mine - 1);
          else if (e.key === "ArrowLeft") go(mine - 1);
          else if (e.key === "ArrowRight") go(mine + 1);
        });
        tile.appendChild(inp);
        word.appendChild(tile);
        inputs.push(inp);
      });
      board.appendChild(word);
    });
    s.appendChild(board);
    const row = make("div", "row ac-row");
    const check = btn("btn-primary", "Check my message");
    /* Not ctx.assessment: home learning does not mark this one, so its own
       button is the only thing that ever would. */
    const canCheck = !(ctx && ctx.noCheck);
    const msg = make("p", "ac-msg");
    msg.setAttribute("role", "status");
    if (canCheck) row.appendChild(check);
    row.appendChild(msg);
    s.appendChild(row);
    let right = false;
    const filled = () => inputs.filter(x => x.value).length;
    const say = () => { right = false; msg.textContent = filled() ? filled() + " of " + inputs.length + " letters filled in." : ""; };
    check.addEventListener("click", () => {
      let got = 0;
      inputs.forEach((inp, i) => {
        const ok = inp.value === letterOf(flat[i]);
        inp.parentNode.dataset.verdict = inp.value ? (ok ? "yes" : "no") : "";
        if (ok) got++;
      });
      right = got === inputs.length;
      msg.textContent = right ? "You cracked it." : got + " of " + inputs.length + " letters right." + (filled() > got ? " Look again at the red ones." : "");
      changed(ctx);
    });
    return {
      section: s,
      get: () => filled() ? { letters: inputs.map(x => x.value || " ").join(""), done: right } : null,
      set: (v) => {
        if (!v || typeof v.letters !== "string") return;
        inputs.forEach((inp, i) => { inp.value = (v.letters[i] || "").trim(); });
        say(); right = !!v.done;
      },
      done: () => canCheck ? right : filled() === inputs.length
    };
  };

  /* ===================================================================
     FIND THE ROUTES
     { type:"routes", title, task, map:"town"|"network", showTotal:true }
     A way across the map is made one road at a time and never visits a place
     twice. A road with no b is a dead end, which bounces the runner back.
     The total is only ever said with showTotal, because on a task whose
     answer is on the slides it is the answer.
     map can also be a map of its own, in the shape of the two below:
     { from, to, w, h, look, places:[{ id, x, y, name }],
       roads:[{ a, b, via:[[x,y]] }], extras, shapes, dots }, extras being
     bits of road that lead nowhere and cannot be pressed.
     =================================================================== */
  const MAPS = {
    town: { name: "Town", from: "A", to: "B", w: 600, h: 410,
      places: [{id:"A",x:523.5,y:239,px:22,py:-10,name:"house A"}, {id:"C",x:521,y:185}, {id:"D",x:521,y:141}, {id:"E",x:520,y:98.5}, 
        {id:"B",x:550,y:98,px:0,py:-22,name:"shop B"}, {id:"F",x:445,y:82.5}, {id:"G",x:381,y:57.5}, {id:"H",x:319,y:105}, {id:"I",x:342.5,y:200}, 
        {id:"J",x:320,y:280}, {id:"K",x:287.5,y:295}, {id:"L",x:111.5,y:341}, {id:"M",x:85,y:216}, {id:"N",x:170,y:182.5}],
      roads: [{a:"A",b:"C"}, {a:"C",b:"D"}, {a:"D",b:"E"}, {a:"E",b:"B"}, {a:"C",b:"I",via:[[475,183],[425,182.5],[395,187.5]]}, 
        {a:"I",b:"J",via:[[315,211],[301,222.5],[301.5,245],[310,267.5]]}, {a:"A",b:"J",via:[[420,261],[355,267.5]]}, 
        {a:"J",b:"K",via:[[302.5,289]]}, {a:"K",b:"L",via:[[288,322.5],[275,351],[200,375],[119,385]]}, {a:"L",b:"M",via:[[105,315],[84,272.5]]}, 
        {a:"M",b:"N",via:[[110,215],[150,185]]}, {a:"M",b:"N",via:[[27.5,125],[42.5,57.5],[136,70],[138,92.5],[157.5,127.5]]}, 
        {a:"N",b:"H",via:[[185,180],[245,146]]}, {a:"H",b:"I",via:[[322.5,135],[339,175]]}, {a:"H",b:"G",via:[[352.5,82.5]]}, {a:"G",b:"F"}, 
        {a:"F",b:"E"}, {a:"F",b:"D",via:[[444,127.5],[457.5,142.5],[495,144]]}, {a:"G",via:[[355,45],[304,12.5]]}, 
        {a:"E",via:[[516,67.5],[503.5,12.5]]}, {a:"A",via:[[530,315],[555,397.5]]}, {a:"K",via:[[245,295],[235,286],[230,269]]}, 
        {a:"N",via:[[180,200],[194,236],[222.5,236],[255,244],[277.5,231]]}, {a:"L",via:[[160,327.5],[185,312.5]]}, 
        {a:"L",via:[[107.5,352.5],[50,369],[15,386]]}],
      extras: [[[550,98],[590,90]], [[194,236],[168.5,242]], [[119,385],[123,398]]],
      shapes: [{x:348.5,y:303,w:111,h:39,turn:-7}, {x:442.5,y:344,w:17,h:31,turn:-6}, {x:110,y:243.5,w:23,h:45,turn:-6}, 
        {x:317.5,y:232.5,w:11,h:26,turn:-14}, {x:154,y:30,w:30,h:30,turn:-30}, {x:44,y:96,w:23,h:21}, {x:47,y:74,w:11,h:11,turn:8}, 
        {x:53,y:232,w:18,h:23}, {x:125,y:346,w:17,h:29,turn:-14}, {x:472,y:99.5,w:16,h:33}, {x:461.5,y:108,w:37,h:16}],
      dots: [[179,158,356,59], [356,184,385,173], [404,169,494,169], [370,213.5,404,203], [421.5,198.5,494,198.5], [538,240.5,543,274], 
        [533.5,86.5,566.5,80]] },
    /* the same idea with data in it: a packet can get there more than one way */
    network: { name: "Computer network", look: "network", from: "A", to: "B", w: 600, h: 340,
      places: [{id:"A",x:52,y:170,name:"your laptop"}, {id:"C",x:175,y:80,name:"router C"}, {id:"D",x:175,y:262,name:"router D"}, 
        {id:"E",x:300,y:170,name:"router E"}, {id:"F",x:425,y:80,name:"router F"}, {id:"G",x:425,y:262,name:"router G"}, 
        {id:"B",x:548,y:170,name:"the web server"}],
      roads: [{a:"A",b:"C"}, {a:"A",b:"D"}, {a:"C",b:"E"}, {a:"D",b:"E"}, {a:"C",b:"F"}, {a:"D",b:"G"}, {a:"E",b:"F"}, {a:"E",b:"G"}, {a:"F",b:"B"}, 
        {a:"G",b:"B"}, {a:"F",via:[[528,34]]}] }
  };
  window.routeMaps = MAPS;
  window.routeMapOf = (b) => typeof b.map === "string" || !b.map ? MAPS[b.map || "town"] || MAPS.town : b.map;
  /* Every way across: used for the total, and by the checks. */
  window.routesOn = function(map, from, to){
    const roads = (map && map.roads) || [], out = [];
    (function go(here, seen, used){
      if (here === to){ out.push(used.join(".")); return; }
      roads.forEach((r, i) => {
        if (!r.b || used.indexOf(i) >= 0) return;
        const there = r.a === here ? r.b : r.b === here ? r.a : null;
        if (!there || seen.indexOf(there) >= 0) return;
        go(there, seen.concat([there]), used.concat([i]));
      });
    })(from, [from], []);
    return out;
  };
  const ROUTE_COLOURS = ["#E8615A", "#2F8FD8", "#2E9E6B", "#B0702A", "#8A4FC9", "#D14E93", "#1F9E9E", "#6B7A1E"];
  window.rRoutes = function(b, ctx){
    const map = window.routeMapOf(b), places = map.places || [], roads = map.roads || [];
    const from = b.from || map.from || "A", to = b.to || map.to || "B";
    const net = map.look === "network", road = net ? "cable" : "road";
    const s = make("section", "routes" + (net ? " ro-net" : ""));
    const spot = {};
    places.forEach(p => { spot[p.id] = p; });
    if (!spot[from] || !spot[to] || !roads.length){
      s.appendChild(make("p", "hint", "This task has no map yet."));
      return { section: s, get: () => null, set: () => {}, done: () => true };
    }
    const all = window.routesOn(map, from, to);
    const NS = "http://www.w3.org/2000/svg";
    const W = map.w || 640, H = map.h || 420;
    const put = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k])); if (parent) parent.appendChild(e); return e; };
    const named = (id) => (spot[id] && spot[id].name) || id;

    const wrap = make("div", "ro-wrap");
    const svg = put("svg", { viewBox: "0 0 " + W + " " + H, class: "ro-map", role: "group", "aria-label": "Map from " + named(from) + " to " + named(to) });
    wrap.appendChild(svg);
    const side = make("div", "ro-side");
    wrap.appendChild(side);
    s.appendChild(wrap);
    const groundG = put("g", {}, svg), caseG = put("g", {}, svg), roadG = put("g", {}, svg), routeG = put("g", {}, svg), nodeG = put("g", {}, svg), hitG = put("g", {}, svg), pinG = put("g", {}, svg);

    (map.shapes || []).forEach(q => put("rect", { x: q.x, y: q.y, width: q.w, height: q.h, rx: 3, class: "ro-shape",
      transform: q.turn ? "rotate(" + q.turn + " " + (q.x + q.w / 2) + " " + (q.y + q.h / 2) + ")" : "" }, groundG));
    /* a row of houses: small squares spaced along a line */
    (map.dots || []).forEach(d => {
      const len = Math.hypot(d[2] - d[0], d[3] - d[1]), n = Math.max(1, Math.round(len / 18)), ang = Math.atan2(d[3] - d[1], d[2] - d[0]) * 180 / Math.PI;
      for (let i = 0; i <= n; i++){
        const x = d[0] + (d[2] - d[0]) * i / n, y = d[1] + (d[3] - d[1]) * i / n;
        put("rect", { x: x - 5, y: y - 5, width: 10, height: 10, class: "ro-shape", transform: "rotate(" + ang + " " + x + " " + y + ")" }, groundG);
      }
    });
    /* a road as a smooth line through the points it bends at */
    const pointsOf = (r) => [[spot[r.a].x, spot[r.a].y]].concat(r.via || []).concat(r.b ? [[spot[r.b].x, spot[r.b].y]] : []);
    function pathOf(pts){
      let d = "M" + pts[0][0] + " " + pts[0][1];
      for (let i = 1; i < pts.length; i++){
        if (i === pts.length - 1) d += " L" + pts[i][0] + " " + pts[i][1];
        else {
          const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
          d += " Q" + pts[i][0] + " " + pts[i][1] + " " + mx + " " + my;
        }
      }
      return d;
    }
    /* an edge under each road and its surface over all the edges, so where
       two meet there is no line across the join */
    const lay = (d) => { put("path", { d: d, class: "ro-edge" }, caseG); return put("path", { d: d, class: "ro-road" }, roadG); };
    (map.extras || []).forEach(line => lay(pathOf(line)));
    const drawn = roads.map(r => lay(pathOf(pointsOf(r))));
    if (net) places.forEach(q => {
      if (q.id === from || q.id === to) return;
      put("rect", { x: q.x - 20, y: q.y - 14, width: 40, height: 28, rx: 6, class: "ro-node" }, nodeG);
      put("circle", { cx: q.x - 11, cy: q.y - 6, r: 2.4, class: "ro-light" }, nodeG);
      put("circle", { cx: q.x - 3, cy: q.y - 6, r: 2.4, class: "ro-light" }, nodeG);
      put("text", { x: q.x, y: q.y + 10, "text-anchor": "middle", class: "ro-nodename" }, nodeG).textContent = q.id;
    });

    let here = from, seen = [from], used = [], found = [], showing = null, guess = "", busy = false;

    const runner = put("circle", { r: 9, class: "ro-runner" }, pinG);
    const placeRunner = (x, y) => { runner.setAttribute("cx", x); runner.setAttribute("cy", y); };
    const pins = {};
    [from, to].forEach((id) => {
      const p = spot[id], g = put("g", { class: "ro-pin", transform: "translate(" + (p.x + (p.px || 0)) + " " + (p.y + (p.py || 0)) + ")" }, pinG);
      put("path", { d: "M0 0C-5 -9 -11 -13 -11 -21A11 11 0 1 1 11 -21C11 -13 5 -9 0 0Z" }, g);
      put("text", { x: 0, y: -16, "text-anchor": "middle" }, g).textContent = id.slice(0, 2);
      pins[id] = g;
    });
    pinG.appendChild(runner);

    const count = make("p", "ro-count");
    const msg = make("p", "ac-msg ro-msg");
    msg.setAttribute("role", "status");
    const acts = make("div", "row ro-acts");
    const undo = btn("btn-ghost", "Back one " + road), again = btn("btn-ghost", "Start this route again");
    acts.appendChild(undo); acts.appendChild(again);
    const list = make("div", "ro-list");
    const guessRow = make("label", "ro-guess");
    guessRow.appendChild(make("span", "", "How many routes do you think there are?"));
    const guessIn = make("input", "ro-guess-in");
    guessIn.type = "text"; guessIn.inputMode = "numeric"; guessIn.maxLength = 3; guessIn.autocomplete = "off";
    guessIn.addEventListener("input", () => { guessIn.value = guessIn.value.replace(/\D/g, ""); guess = guessIn.value; changed(ctx); });
    guessRow.appendChild(guessIn);
    side.appendChild(count); side.appendChild(msg); side.appendChild(acts); side.appendChild(list);
    if (!b.showTotal) side.appendChild(guessRow);

    const nextFrom = (id) => roads.map((r, i) => ({ r, i, to: r.a === id ? (r.b || null) : r.b === id ? r.a : undefined }))
                                  .filter(x => x.to !== undefined && used.indexOf(x.i) < 0);
    function paint(){
      routeG.innerHTML = ""; hitG.innerHTML = "";
      const lit = showing !== null ? found[showing].split(".").map(Number) : used;
      const colour = ROUTE_COLOURS[(showing !== null ? showing : found.length) % ROUTE_COLOURS.length];
      lit.forEach(i => put("path", { d: drawn[i].getAttribute("d"), class: "ro-route", stroke: colour }, routeG));
      if (showing === null && here !== to){
        nextFrom(here).forEach(x => {
          put("path", { d: drawn[x.i].getAttribute("d"), class: "ro-next" }, routeG);
          /* the road itself is a thin line, so what is pressed is a wide
             unseen one over it */
          const hit = put("path", { d: drawn[x.i].getAttribute("d"), class: "ro-hit", tabindex: "0", role: "button",
            "aria-label": x.to && spot[x.to].name ? "Take the " + road + " to " + named(x.to) : "Take this " + road }, hitG);
          hit.addEventListener("click", () => take(x));
          hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); take(x); } });
        });
      }
      const p = spot[showing !== null ? to : here];
      placeRunner(p.x, p.y);
      count.textContent = "Routes found: " + found.length + (b.showTotal ? " of " + all.length : "");
      undo.disabled = !used.length || showing !== null; again.disabled = !used.length || showing !== null;
      list.innerHTML = "";
      found.forEach((_, i) => {
        const n = btn("ro-chip" + (showing === i ? " on" : ""), String(i + 1));
        n.style.setProperty("--ro-c", ROUTE_COLOURS[i % ROUTE_COLOURS.length]);
        n.setAttribute("aria-label", "Show route " + (i + 1));
        n.setAttribute("aria-pressed", showing === i ? "true" : "false");
        n.addEventListener("click", () => {
          showing = showing === i ? null : i;
          msg.textContent = showing === null ? startWords() : "This is route " + (i + 1) + ". Press " + (i + 1) + " again to carry on.";
          paint();
        });
        list.appendChild(n);
      });
    }
    const startWords = () => here === from ? "Click a glowing " + road + " to set off from " + named(from) + "." : "Click the next " + road + ".";
    /* the runner follows the road rather than jumping to its end */
    async function run(i, backwards, part){
      if (still() || !drawn[i].getTotalLength) return;
      const path = drawn[i], len = path.getTotalLength() * (part || 1), t0 = performance.now(), ms = Math.min(520, 160 + len * 1.4);
      await new Promise(done => {
        const step = (now) => {
          const k = Math.min(1, (now - t0) / ms), full = path.getTotalLength();
          const q = path.getPointAtLength(backwards ? full - len * k : len * k);
          placeRunner(q.x, q.y);
          if (k < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
        /* frames stop in a tab nobody is looking at, and the map would stay
           locked until they came back */
        setTimeout(done, ms + 250);
      });
    }
    async function take(x){
      if (busy) return;
      busy = true;
      const backwards = x.r.b === here && x.r.a !== here;
      if (!x.to){
        await run(x.i, false, .85);
        msg.textContent = net ? "That " + road + " is not plugged into anything. Try another one." : "Dead end. You would have to turn back, so try another road.";
        busy = false; paint(); return;
      }
      if (seen.indexOf(x.to) >= 0){
        await run(x.i, backwards, .5);
        msg.textContent = "That " + road + " goes back to somewhere you have already been. Try another one.";
        busy = false; paint(); return;
      }
      await run(x.i, backwards);
      used = used.concat([x.i]); here = x.to; seen = seen.concat([here]);
      busy = false;
      if (here !== to){
        const on = nextFrom(here).some(n => n.to && seen.indexOf(n.to) < 0);
        msg.textContent = on ? "Click the next " + road + "." : "There is nowhere left to go from here. Go back one " + road + ", or start this route again.";
        paint(); return;
      }
      const key = used.join(".");
      const was = found.indexOf(key);
      paint();
      if (was < 0){
        found = found.concat([key]);
        msg.textContent = "Route " + found.length + " found." + (b.showTotal && found.length === all.length ? " That is every route there is." : " Now find a different one.");
        changed(ctx);
      } else msg.textContent = "You already have that one. It is route " + (was + 1) + ". Try a different way.";
      pop(count);
      await wait(still() ? 0 : 750);
      here = from; seen = [from]; used = [];
      paint();
    }
    undo.addEventListener("click", () => {
      if (busy || !used.length) return;
      used = used.slice(0, -1); seen = seen.slice(0, -1); here = seen[seen.length - 1];
      msg.textContent = startWords(); paint();
    });
    again.addEventListener("click", () => { if (busy) return; used = []; seen = [from]; here = from; msg.textContent = startWords(); paint(); });
    msg.textContent = startWords();
    paint();
    return {
      section: s,
      get: () => found.length || guess ? { found: found.slice(), guess } : null,
      set: (v) => {
        if (!v) return;
        /* a route on a map that has been changed since is no longer one */
        found = (Array.isArray(v.found) ? v.found : []).filter(k => all.indexOf(k) >= 0);
        guess = String(v.guess || ""); guessIn.value = guess;
        paint();
      },
      done: () => found.length >= Math.min(3, all.length)
    };
  };

  /* ===================================================================
     SEARCH AND SORT
     { type:"algo", kind:"linear"|"binary"|"bubble", title, task,
       items:[...], find:["Dave","Ken"] }
     The two searches keep every box shut, because that is how a computer
     sees a list: it finds out what is in a box by looking in it. A list in
     order is what a binary search needs, so one given out of order is put
     in order. With an even number of boxes left the middle one is the left
     of the two, the way the slides teach it.
     =================================================================== */
  const sameItem = (a, c) => String(a).trim().toLowerCase() === String(c).trim().toLowerCase();
  const isNumber = (x) => String(x).trim() !== "" && !isNaN(Number(x));
  const compareItems = (a, c) => isNumber(a) && isNumber(c) ? Number(a) - Number(c)
    : String(a).toLowerCase() < String(c).toLowerCase() ? -1 : String(a).toLowerCase() > String(c).toLowerCase() ? 1 : 0;
  window.algoKit = {
    compare: compareItems,
    /* what a search looks at on the way to a target, for the builder's
       preview and for checking a lesson's own answers */
    linear: (items, want) => { const out = []; for (const x of items){ out.push(x); if (sameItem(x, want)) break; } return out; },
    binary: (items, want) => {
      const list = items.slice().sort(compareItems), out = [];
      let lo = 0, hi = list.length - 1;
      while (lo <= hi){
        const mid = Math.floor((lo + hi) / 2);
        out.push(list[mid]);
        const c = compareItems(want, list[mid]);
        if (!c) break;
        if (c < 0) hi = mid - 1; else lo = mid + 1;
      }
      return out;
    }
  };

  window.rAlgo = function(b, ctx){
    const kind = b.kind === "binary" || b.kind === "bubble" ? b.kind : "linear";
    let items = (b.items || []).map(x => String(x).trim()).filter(Boolean);
    const s = make("section", "algo algo-" + kind);
    if (items.length < 2){
      s.appendChild(make("p", "hint", "This task has no list yet."));
      return { section: s, get: () => null, set: () => {}, done: () => true };
    }
    return kind === "bubble" ? bubble(b, ctx, items, s) : search(b, ctx, kind, items, s);
  };

  function search(b, ctx, kind, items, s){
    const byHalves = kind === "binary";
    if (byHalves) items = items.slice().sort(compareItems);
    const numbers = items.every(isNumber);
    const find = (b.find || []).map(x => String(x).trim()).filter(Boolean);
    const targets = find.length ? find : [items[Math.min(items.length - 1, 3)]];
    const doneWith = {};                 // target -> what was looked at, in order
    let at = 0, lo = 0, hi = items.length - 1, looked = [], phase = "look", slips = 0, watching = 0;

    const top = make("div", "al-top");
    const want = make("p", "al-want"), checks = make("p", "al-checks");
    top.appendChild(want); top.appendChild(checks);
    const watch = btn("btn-ghost", "Watch it"), again = btn("btn-ghost", "Start again");
    top.appendChild(watch); top.appendChild(again);
    s.appendChild(top);
    const boxes = make("div", "al-boxes");
    boxes.style.setProperty("--al-n", items.length);
    s.appendChild(boxes);
    const cells = items.map((x, i) => {
      const n = btn("al-box");
      n.addEventListener("click", () => { if (!watching) press(i); });
      boxes.appendChild(n);
      return n;
    });
    const msg = make("p", "ac-msg al-msg");
    msg.setAttribute("role", "status");
    s.appendChild(msg);
    const halves = make("div", "row al-halves");
    s.appendChild(halves);
    const log = make("div", "al-log");
    s.appendChild(log);

    const target = () => targets[at];
    const middle = () => Math.floor((lo + hi) / 2);
    const side = (x) => {               // which side of x the target is, in words
      const c = compareItems(target(), x);
      return numbers ? (c < 0 ? "smaller than" : "bigger than") : (c < 0 ? "before" : "after");
    };
    const says = (x) => numbers ? target() + " is " + side(x) + " " + x + "." : target() + " comes " + side(x) + " " + x + " in the alphabet.";
    const opening = () => byHalves ? "Click the box in the middle of the list." : "Click the first box to look inside.";

    function draw(){
      want.innerHTML = "";
      if (at < targets.length){ want.appendChild(document.createTextNode("Find ")); want.appendChild(make("b", "al-target", target())); }
      else want.textContent = "All found";
      checks.textContent = "Checks: " + looked.length;
      cells.forEach((n, i) => {
        const open = looked.indexOf(i) >= 0, hit = open && at < targets.length && sameItem(items[i], target());
        const out = byHalves && (i < lo || i > hi) && !hit;
        n.className = "al-box" + (open ? " open" : "") + (hit ? " hit" : "") + (out ? " out" : "");
        n.innerHTML = "";
        n.appendChild(make("span", "al-in", open ? items[i] : "?"));
        n.appendChild(make("span", "al-n", String(i + 1)));
        n.setAttribute("aria-label", "Box " + (i + 1) + (open ? ", " + items[i] : out ? ", thrown away" : ", shut"));
        n.disabled = out || at >= targets.length;
      });
      halves.innerHTML = "";
      if (phase === "half" && !watching){
        const m = items[looked[looked.length - 1]];
        [["before", "Throw away " + m + " and everything before it"], ["after", "Throw away " + m + " and everything after it"]].forEach(([which, words]) => {
          const n = btn("btn-ghost al-half", words);
          n.addEventListener("click", () => cut(which));
          halves.appendChild(n);
        });
      }
      if (phase === "found" && !watching){
        const n = btn("btn-primary", at < targets.length - 1 ? "Find the next one" : "Finish");
        n.addEventListener("click", () => { at++; reset(at < targets.length ? opening() : "You have finished every search. Compare how many checks each one took."); });
        halves.appendChild(n);
      }
      log.innerHTML = "";
      const names = targets.filter(t => doneWith[t]);
      if (names.length){
        const t = make("table", "al-table"), hr = make("tr");
        ["Looking for", "Checks", "What was checked, in order"].forEach(h => hr.appendChild(make("th", "", h)));
        const th = make("thead"); th.appendChild(hr); t.appendChild(th);
        const body = make("tbody");
        names.forEach(name => {
          const tr = make("tr");
          tr.appendChild(make("td", "", name));
          tr.appendChild(make("td", "al-num", String(doneWith[name].length)));
          tr.appendChild(make("td", "", doneWith[name].join(", ")));
          body.appendChild(tr);
        });
        t.appendChild(body); log.appendChild(t);
      }
      watch.hidden = at >= targets.length; again.textContent = at >= targets.length ? "Do it all again" : "Start again";
      watch.textContent = watching ? "Stop" : "Watch it";
    }
    function reset(words){
      lo = 0; hi = items.length - 1; looked = []; phase = "look";
      msg.textContent = words || opening();
      draw();
    }
    function finish(){
      phase = "found";
      const names = looked.map(i => items[i]);
      if (!watching){ doneWith[target()] = names; changed(ctx); }
      msg.textContent = "Found " + target() + " in " + plural(names.length, "check") + ".";
    }
    function gone(){
      phase = "found";
      if (!watching){ doneWith[target()] = looked.map(i => items[i]); changed(ctx); }
      msg.textContent = target() + " is not in the list. It took " + plural(looked.length, "check") + " to be sure.";
    }
    /* what looking in a box does, whoever is doing it */
    function look(i){
      looked.push(i);
      const x = items[i];
      if (sameItem(x, target())){ finish(); draw(); pop(cells[i]); return; }
      if (byHalves){ phase = "half"; msg.textContent = says(x) + (watching ? "" : " Which boxes can you throw away?"); }
      else if (i === items.length - 1) gone();
      else msg.textContent = x + " is not " + target() + ". Check the next box.";
      draw();
      glide(cells[i], [{ transform: "rotateX(80deg)" }, { transform: "none" }], { duration: 220 });
    }
    function press(i){
      if (at >= targets.length || phase === "found") return;
      if (phase === "half"){ msg.textContent = "First choose which boxes to throw away."; return; }
      if (byHalves){
        const m = middle();
        if (i !== m){
          slips++; shake(cells[i]);
          msg.textContent = "That is not the middle. Boxes " + (lo + 1) + " to " + (hi + 1) + " are left. Add them together and halve it: (" +
            (lo + 1) + " + " + (hi + 1) + ") ÷ 2 = " + (lo + hi + 2) / 2 + ((lo + hi) % 2 ? ", so use the one on the left." : ".");
          return;
        }
      } else if (i !== looked.length){
        slips++; shake(cells[i]);
        msg.textContent = i < looked.length ? "You have already looked in that box." : "A linear search checks every box in order. Box " + (looked.length + 1) + " is next.";
        return;
      }
      look(i);
    }
    function cut(which){
      const m = looked[looked.length - 1], c = compareItems(target(), items[m]);
      if ((which === "after") !== (c < 0)){
        slips++;
        msg.textContent = "Look again. " + says(items[m]) + " So which side of " + items[m] + " could " + target() + " be on?";
        return;
      }
      if (which === "after") hi = m - 1; else lo = m + 1;
      phase = "look";
      if (lo > hi) gone();
      else msg.textContent = plural(hi - lo + 1, "box is", "boxes are") + " left. Click the one in the middle.";
      draw();
    }
    watch.addEventListener("click", async () => {
      if (watching){ watching = 0; reset(); return; }
      const me = watching = Date.now() + Math.random();
      reset(byHalves ? "Watch: look in the middle, then throw away the half it cannot be in." : "Watch: look in every box, one at a time, from the start.");
      const beat = byHalves ? 1500 : 650;
      await wait(beat);
      while (watching === me && phase !== "found"){
        if (phase === "look"){ look(byHalves ? middle() : looked.length); await wait(beat); }
        else {
          const m = looked[looked.length - 1];
          if (compareItems(target(), items[m]) < 0){ hi = m - 1; msg.textContent = "So " + items[m] + " and everything after it can go."; }
          else { lo = m + 1; msg.textContent = "So " + items[m] + " and everything before it can go."; }
          phase = "look";
          if (lo > hi) gone();
          draw(); await wait(beat);
        }
      }
      if (watching !== me) return;
      const last = msg.textContent;
      watching = 0;
      reset(last + " Now you do it. " + opening());
    });
    again.addEventListener("click", () => {
      watching = 0;
      if (at >= targets.length) at = 0;
      reset();
    });
    reset();
    return {
      section: s,
      get: () => Object.keys(doneWith).length || slips ? { found: Object.assign({}, doneWith), slips } : null,
      set: (v) => {
        if (!v) return;
        const f = v.found || {};
        targets.forEach(t => { if (Array.isArray(f[t])) doneWith[t] = f[t].map(String); });
        slips = clampInt(v.slips, 0, 1e6, 0);
        const left = targets.findIndex(t => !doneWith[t]);
        at = left < 0 ? targets.length : left;
        reset(left < 0 ? "You have finished every search. Compare how many checks each one took." : undefined);
      },
      done: () => targets.every(t => doneWith[t])
    };
  }

  function bubble(b, ctx, given, s){
    const numbers = given.every(isNumber);
    let list, i, end, pass, swaps, compares, swappedNow, phase;     // the sort as it stands
    let sortedTimes = 0, slips = 0, mine = 0, running = 0, passes = 0, speed = 1;
    const top = make("div", "al-top");
    const stat = {};
    ["Pass", "Comparisons", "Swaps"].forEach(name => {
      const p = make("p", "al-checks", name + ": "), v = make("b", "", "0");
      p.appendChild(v); top.appendChild(p); stat[name] = v;
    });
    const watch = btn("btn-ghost", "Watch it");
    const quick = btn("btn-ghost", "Speed: normal");
    const again = btn("btn-ghost", "Start again");
    const fresh = btn("btn-ghost", numbers ? "New numbers" : "Mix them up");
    [watch, quick, again, fresh].forEach(n => top.appendChild(n));
    s.appendChild(top);
    const bars = make("div", "al-bars" + (numbers ? "" : " al-words"));
    s.appendChild(bars);
    const msg = make("p", "ac-msg al-msg");
    msg.setAttribute("role", "status");
    s.appendChild(msg);
    const acts = make("div", "row al-halves");
    const swapB = btn("btn-primary", "Swap them"), leaveB = btn("btn-primary al-leave", "Leave them");
    acts.appendChild(swapB); acts.appendChild(leaveB);
    s.appendChild(acts);
    s.appendChild(make("p", "al-key", "Purple means that one is in its final place."));
    const SPEEDS = [["slow", 1.8], ["normal", 1], ["fast", .35]];
    let sp = 1;
    quick.addEventListener("click", () => { sp = (sp + 1) % 3; speed = SPEEDS[sp][1]; quick.textContent = "Speed: " + SPEEDS[sp][0]; });

    const top1 = () => Math.max(...list.map(Number), 1);
    function draw(){
      bars.innerHTML = "";
      const most = numbers ? top1() : 1;
      list.forEach((x, k) => {
        const n = make("div", "al-bar" + (phase !== "sorted" && (k === i || k === i + 1) ? " now" : "") + (phase === "sorted" || k > end ? " sorted" : ""));
        if (numbers) n.style.setProperty("--al-h", Math.max(.12, Number(x) / most));
        n.appendChild(make("span", "", x));
        bars.appendChild(n);
      });
      stat.Pass.textContent = String(pass); stat.Comparisons.textContent = String(compares); stat.Swaps.textContent = String(swaps);
      const on = phase === "ask" && !running;
      acts.hidden = !on;
      watch.textContent = running ? "Stop" : compares ? "Let it finish" : "Watch it";
      watch.hidden = phase === "sorted";
      quick.hidden = !running;
      bars.setAttribute("aria-label", "The list: " + list.join(", "));
    }
    const question = () => "Compare " + list[i] + " and " + list[i + 1] + ". Do they need to swap?";
    function start(items, words){
      list = items.slice(); i = 0; end = list.length - 1; pass = 1; swaps = 0; compares = 0; swappedNow = 0; phase = "ask";
      msg.textContent = words || question();
      draw();
    }
    /* one comparison carried out, whoever decided it */
    async function step(){
      const need = compareItems(list[i], list[i + 1]) > 0;
      compares++;
      if (need){
        swaps++; swappedNow++;
        const a = bars.children[i], c = bars.children[i + 1];
        const gap = c.getBoundingClientRect().left - a.getBoundingClientRect().left;
        const ms = { duration: 300 * Math.max(.4, speed) };
        await Promise.all([glide(a, [{ transform: "none" }, { transform: "translate(" + gap / 2 + "px,-14px)" }, { transform: "translateX(" + gap + "px)" }], ms),
                           glide(c, [{ transform: "none" }, { transform: "translate(" + -gap / 2 + "px,10px)" }, { transform: "translateX(" + -gap + "px)" }], ms)]);
        const t = list[i]; list[i] = list[i + 1]; list[i + 1] = t;
      }
      i++;
      let said = "";
      if (i >= end){
        const settled = list[end], clean = !swappedNow;
        end--; passes = Math.max(passes, pass);
        if (clean || end < 1){
          phase = "sorted"; end = -1;
          sortedTimes++;
          said = (clean ? "No swaps in that whole pass, so the list is sorted. " : "The list is sorted. ") +
                 "It took " + plural(pass, "pass", "passes") + ", " + plural(compares, "comparison") + " and " + plural(swaps, "swap") + ".";
          changed(ctx);
        } else {
          said = "End of pass " + pass + ". " + settled + " has bubbled to the end. ";
          pass++; i = 0; swappedNow = 0;
        }
      }
      draw();
      msg.textContent = said + (phase === "sorted" ? "" : question());
    }
    async function choose(swap){
      if (running || phase !== "ask") return;
      const need = compareItems(list[i], list[i + 1]) > 0;
      if (swap !== need){
        slips++;
        [bars.children[i], bars.children[i + 1]].forEach(shake);
        const same = !compareItems(list[i], list[i + 1]);
        msg.textContent = need
          ? list[i] + (numbers ? " is bigger than " : " comes after ") + list[i + 1] + ", so they do need to swap."
          : same ? "They are the same, so they stay where they are."
          : list[i] + (numbers ? " is smaller than " : " comes before ") + list[i + 1] + ", so they are already in order.";
        return;
      }
      mine++;
      phase = "moving";
      await step();
      if (phase === "moving"){ phase = "ask"; draw(); }
      changed(ctx);
    }
    swapB.addEventListener("click", () => choose(true));
    leaveB.addEventListener("click", () => choose(false));
    watch.addEventListener("click", async () => {
      if (running){ running = 0; draw(); msg.textContent = question(); return; }
      if (phase !== "ask") return;
      const me = running = Date.now() + Math.random();
      draw();
      while (running === me && phase === "ask"){
        msg.textContent = question();
        await wait(620 * speed);
        if (running !== me) return;
        await step();
        if (phase === "ask") await wait(260 * speed);
      }
      if (running === me){ running = 0; draw(); }
    });
    again.addEventListener("click", () => { running = 0; start(given); });
    fresh.addEventListener("click", () => {
      running = 0;
      if (!numbers){ start(shuffled(given)); return; }
      const made = [];
      while (made.length < given.length){ const n = String(1 + Math.floor(Math.random() * 20)); if (made.indexOf(n) < 0) made.push(n); }
      start(made);
    });
    start(given);
    return {
      section: s,
      get: () => sortedTimes || mine || slips ? { sorted: sortedTimes, mine, slips, passes } : null,
      set: (v) => {
        if (!v) return;
        sortedTimes = clampInt(v.sorted, 0, 1e6, 0); mine = clampInt(v.mine, 0, 1e6, 0);
        slips = clampInt(v.slips, 0, 1e6, 0); passes = clampInt(v.passes, 0, 1e6, 0);
      },
      done: () => sortedTimes > 0
    };
  }

  /* ===================================================================
     THE IMAGE LAB
     { type:"imagelab", title, task, goals:true }
     One picture stored at whatever resolution and colour depth is picked,
     with the sum that gives its size worked out underneath. The things to
     try tick themselves off, and nothing waits for them.

     Pictures only. The same idea for sound means listening to it, and
     students have no headphones, so that stays on the teacher's slides.
     =================================================================== */
  const fileSize = (bits) => {
    const bytes = bits / 8;
    return bytes < 1000 ? commas(bytes) + (bytes === 1 ? " byte" : " bytes") : bytes < 1e6 ? (bytes / 1000).toFixed(bytes < 1e4 ? 1 : 0) + " KB" : (bytes / 1e6).toFixed(1) + " MB";
  };
  const IMAGE_GOALS = [
    { text: "Try three different resolutions. What happens to the picture, and to the file size?", ok: (t) => t.a.length >= 3 },
    { text: "Try three different colour depths. What happens to the colours?", ok: (t) => t.b.length >= 3 },
    { text: "Make the file 1,024 bytes or less, but keep at least 16 colours.", ok: (t, now) => t.a.length + t.b.length > 2 && now.bits <= 8192 && now.b >= 4 },
    { text: "Make the best quality picture you can. How big is the file now?", ok: (t, now) => now.a === 256 && now.b === 24 }
  ];

  /* a hot air balloon over hills: smooth sky for the colours to band in,
     and an outline that can still be made out at very few pixels */
  function paintScene(c, S){
    const k = S / 256;
    c.save(); c.scale(k, k);
    const sky = c.createLinearGradient(0, 0, 0, 190);
    sky.addColorStop(0, "#2A6FC4"); sky.addColorStop(.55, "#8CC4EE"); sky.addColorStop(1, "#FCE3B4");
    c.fillStyle = sky; c.fillRect(0, 0, 256, 256);
    const sun = c.createRadialGradient(208, 150, 4, 208, 150, 46);
    sun.addColorStop(0, "#FFF6CF"); sun.addColorStop(.3, "#FFE08A"); sun.addColorStop(1, "rgba(255,224,138,0)");
    c.fillStyle = sun; c.fillRect(150, 90, 106, 110);
    c.fillStyle = "rgba(255,255,255,.85)";
    [[42, 44, 20], [60, 38, 24], [82, 46, 18], [196, 60, 16], [212, 54, 20], [230, 62, 14]].forEach(q => { c.beginPath(); c.ellipse(q[0], q[1], q[2], q[2] * .55, 0, 0, 7); c.fill(); });
    const hill = (col, y, a, f, p) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 256; x += 4) c.lineTo(x, y + Math.sin(x / f + p) * a); c.lineTo(256, 256); c.fill(); };
    hill("#7FB08A", 188, 12, 40, 1); hill("#4F8F5B", 206, 10, 30, 3); hill("#2F6B3F", 228, 8, 36, 5);
    /* the balloon, in stripes */
    const cx = 116, cy = 92, R = 54;
    c.save();
    c.beginPath(); c.moveTo(cx - 14, cy + 72); c.bezierCurveTo(cx - 26, cy + 48, cx - R, cy + 34, cx - R, cy); c.arc(cx, cy, R, Math.PI, 0); c.bezierCurveTo(cx + R, cy + 34, cx + 26, cy + 48, cx + 14, cy + 72); c.closePath(); c.clip();
    ["#D7342B", "#F6B02C", "#D7342B", "#F6B02C", "#D7342B"].forEach((col, n) => { c.fillStyle = col; c.fillRect(cx - R + n * R * .4, cy - R, R * .4 + 1, 140); });
    const shade = c.createRadialGradient(cx - 18, cy - 20, 6, cx, cy, 74);
    shade.addColorStop(0, "rgba(255,255,255,.45)"); shade.addColorStop(.5, "rgba(255,255,255,0)"); shade.addColorStop(1, "rgba(0,0,0,.35)");
    c.fillStyle = shade; c.fillRect(cx - R, cy - R, R * 2, 140);
    c.restore();
    c.strokeStyle = "#5A3A1E"; c.lineWidth = 2;
    [[-12, -9], [12, 9]].forEach(q => { c.beginPath(); c.moveTo(cx + q[0], cy + 72); c.lineTo(cx + q[1], cy + 88); c.stroke(); });
    c.fillStyle = "#8A5A2E"; c.fillRect(cx - 11, cy + 87, 22, 16);
    c.fillStyle = "#6B431F"; c.fillRect(cx - 11, cy + 87, 22, 4);
    c.restore();
  }
  /* The best set of so many colours for this picture: the pixels are split
     again and again across whichever colour varies most, and each group
     becomes its average. */
  function bestColours(px, n){
    let groups = [px];
    while (groups.length < n){
      let pick = -1, chan = 0, wide = 0;
      groups.forEach((g, gi) => {
        if (g.length < 2) return;
        for (let ch = 0; ch < 3; ch++){
          let lo = 255, hi = 0;
          g.forEach(p => { if (p[ch] < lo) lo = p[ch]; if (p[ch] > hi) hi = p[ch]; });
          const w = (hi - lo) * Math.sqrt(g.length);
          if (w > wide){ wide = w; pick = gi; chan = ch; }
        }
      });
      if (pick < 0) break;
      const g = groups[pick].sort((a, c) => a[chan] - c[chan]), m = g.length >> 1;
      groups.splice(pick, 1, g.slice(0, m), g.slice(m));
    }
    groups.forEach(g => {
      const avg = [0, 1, 2].map(ch => Math.round(g.reduce((t, p) => t + p[ch], 0) / g.length));
      g.forEach(p => { p[3] = avg; });
    });
  }

  window.rImageLab = function(b, ctx){
    const s = make("section", "imagelab");
    const SIZES = [8, 16, 32, 64, 128, 256], DEPTHS = [1, 2, 4, 8, 24];
    /* a start that meets none of the goals */
    const now = { a: 64, b: 8, bits: 0 };
    const tried = { a: [now.a], b: [now.b] };
    let ticks = [];
    const wrap = make("div", "il-wrap");
    const view = make("div", "il-view"), side = make("div", "il-side");
    wrap.appendChild(view); wrap.appendChild(side);
    s.appendChild(wrap);
    const canvas = make("canvas", "il-canvas");
    canvas.width = 256; canvas.height = 256;
    canvas.setAttribute("role", "img");
    view.appendChild(canvas);
    const c = canvas.getContext && canvas.getContext("2d");

    const pickers = [];
    function picker(label, key, list, words){
      const w = make("div", "il-pick");
      w.appendChild(make("span", "il-label", label));
      const r = make("div", "il-opts");
      const btns = list.map(v => {
        const n = btn("il-opt", words(v));
        n.addEventListener("click", () => {
          now[key] = v;
          if (tried[key].indexOf(v) < 0) tried[key].push(v);
          paint(); changed(ctx);
        });
        r.appendChild(n);
        return n;
      });
      w.appendChild(r); side.appendChild(w);
      pickers.push(() => btns.forEach((n, i) => { const on = list[i] === now[key]; n.classList.toggle("on", on); n.setAttribute("aria-pressed", on ? "true" : "false"); }));
    }
    picker("Resolution (pixels across and down)", "a", SIZES, v => v + " × " + v);
    picker("Colour depth (bits for each pixel)", "b", DEPTHS, v => String(v));
    const sums = make("div", "il-sums");
    side.appendChild(sums);
    const goals = b.goals === false ? [] : IMAGE_GOALS;
    const goalBox = make("ul", "il-goals");
    if (goals.length){ s.appendChild(make("h4", "il-goals-h", "Things to try")); s.appendChild(goalBox); }
    goals.forEach(g => { const li = make("li", "", g.text); goalBox.appendChild(li); ticks.push(false); });

    /* the whole scene once, at full size, then shrunk from each time */
    let master = null;
    function paintImage(){
      if (!c) return;
      if (!master){ master = document.createElement("canvas"); master.width = master.height = 256; paintScene(master.getContext("2d"), 256); }
      const n = now.a, small = document.createElement("canvas");
      small.width = small.height = n;
      const q = small.getContext("2d", { willReadFrequently: true });
      q.imageSmoothingEnabled = true; q.imageSmoothingQuality = "high";
      q.drawImage(master, 0, 0, n, n);
      if (now.b < 24){
        const data = q.getImageData(0, 0, n, n), d = data.data, px = [];
        for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2], null]);
        if (now.b === 1){
          const light = px.map(p => .3 * p[0] + .59 * p[1] + .11 * p[2]);
          const mid = light.slice().sort((x, y) => x - y)[light.length >> 1];
          px.forEach((p, i) => { p[3] = light[i] > mid ? [255, 255, 255] : [0, 0, 0]; });
        } else bestColours(px.slice(), Math.pow(2, now.b));
        px.forEach((p, i) => { d[i * 4] = p[3][0]; d[i * 4 + 1] = p[3][1]; d[i * 4 + 2] = p[3][2]; });
        q.putImageData(data, 0, 0);
      }
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, 256, 256);
      c.drawImage(small, 0, 0, 256, 256);
      canvas.setAttribute("aria-label", "A hot air balloon over hills, " + n + " by " + n + " pixels, " + commas(Math.pow(2, now.b)) + " colours");
    }

    function paint(){
      pickers.forEach(f => f());
      now.bits = now.a * now.a * now.b;
      paintImage();
      sums.innerHTML = "";
      const line = (label, sum) => { const p = make("p", "il-sum"); p.appendChild(make("span", "", label)); p.appendChild(make("b", "", sum)); sums.appendChild(p); };
      line("Number of pixels", now.a + " × " + now.a + " = " + commas(now.a * now.a));
      line("Colours it can use", commas(Math.pow(2, now.b)));
      line("Bits", commas(now.a * now.a) + " × " + now.b + " = " + commas(now.bits));
      line("File size", commas(now.bits) + " ÷ 8 = " + fileSize(now.bits));
      goals.forEach((g, i) => {
        const li = goalBox.children[i];
        if (!ticks[i] && g.ok(tried, now)){ ticks[i] = true; pop(li); }
        li.classList.toggle("done", ticks[i]);
      });
    }
    paint();
    return {
      section: s,
      get: () => tried.a.length + tried.b.length > 2
        ? { a: tried.a.slice(), b: tried.b.slice(), ticks: ticks.slice(), at: [now.a, now.b] } : null,
      set: (v) => {
        if (!v) return;
        const keep = (got, from) => (Array.isArray(got) ? got : []).filter(x => from.indexOf(x) >= 0);
        if (keep(v.a, SIZES).length) tried.a = keep(v.a, SIZES);
        if (keep(v.b, DEPTHS).length) tried.b = keep(v.b, DEPTHS);
        if (Array.isArray(v.ticks)) ticks = goals.map((_, i) => !!v.ticks[i]);
        if (Array.isArray(v.at)){ if (SIZES.indexOf(v.at[0]) >= 0) now.a = v.at[0]; if (DEPTHS.indexOf(v.at[1]) >= 0) now.b = v.at[1]; }
        paint();
      },
      done: () => goals.length ? ticks.filter(Boolean).length >= 2 : tried.a.length > 1 && tried.b.length > 1
    };
  };
})();
