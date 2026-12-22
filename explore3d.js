/* Explore in 3D: a scene a student turns round and clicks on, finding out
   about each thing in it, then sorting what they found into a table.

   { type:"explore3d", title, task, scene:"desk", sort:true, usedFor:true,
     items:[{ key, name, info, kind:"input"|"output", off }] }

   scene names one of SCENES below, which is built from shapes in code, so
   there is no model file to fetch and nothing to keep in step with one.
   items is only what a teacher changed: a scene carries its own starting
   name, words and answer for every thing in it, and a lesson that says
   nothing about an item gets those. off leaves an item out of the lesson
   altogether (it stays on the desk, but cannot be clicked).

   What is saved is small: which things were found, which column each was
   put in, and the "What might this be used for?" words.
     { found:[key], put:{ key:"input" }, used:{ key:"words" } }
   Nothing is marked here. The answers are on the slides, so there is no
   Check button and a thing in the wrong column says nothing.

   Three.js is fetched the first time a 3D task is drawn, never on a page
   without one. three/three.min.js holds only the parts this file uses: it
   is three 0.188.0 (MIT, three/LICENSE) cut down and minified with esbuild,
   from an entry file that re-exports the names in the list below
   (WebGLRenderer, Scene ... MathUtils). Add to both if a scene needs more.

   When WebGL will not start, which happens on a locked down computer with
   its graphics turned off, the same things are offered as a list of
   buttons. Nobody is left in front of a black box with no way on. */
(function(){
  "use strict";

  const BASE = (document.currentScript && document.currentScript.src) || location.href;
  let threeLoading = null;
  const loadThree = () => threeLoading || (threeLoading = import(new URL("three/three.min.js", BASE).href));

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const ico = (name) => {
    const n = document.createElement("span");
    n.className = "g-ico"; n.setAttribute("aria-hidden", "true");
    if (window.hubIcons) n.innerHTML = window.hubIcons.icon(name).replace(/width="\d+" height="\d+"/, 'width="1em" height="1em"');
    return n;
  };
  const iconBtn = (cls, icon, text, title) => {
    const b = make("button", cls);
    b.type = "button";
    b.appendChild(ico(icon));
    if (text) b.appendChild(make("span", "x3d-words", text));
    if (title){ b.title = title; b.setAttribute("aria-label", title); }
    return b;
  };
  const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const USED_MAX = 300;

  /* ---------------- the scenes ---------------- */

  /* A small picture drawn on a canvas, for a screen or a key top. */
  function canvasTex(T, w, h, draw){
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  const SCENES = {};

  SCENES.desk = {
    name: "Computer desk",
    items: [
      { key:"keyboard", name:"Keyboard", kind:"input",
        info:"You press the keys to type letters, numbers and commands. Each key presses on a switch underneath it, and the computer works out which key it was." },
      { key:"mouse", name:"Mouse", kind:"input",
        info:"You slide it across the desk to move the pointer on the screen. A light underneath watches the desk move past, and the buttons let you click on things." },
      { key:"microphone", name:"Microphone", kind:"input",
        info:"Picks up sound, like your voice, and turns it into a signal the computer can record, store or send. Used for video calls, voice messages and recording music." },
      { key:"webcam", name:"Webcam", kind:"input",
        info:"A small camera on top of the screen. It captures moving pictures so the computer can send your face in a video call or take a photo." },
      { key:"scanner", name:"Scanner", kind:"input",
        info:"Shines a bright light across a page and reads what bounces back, turning a paper document or a drawing into a picture on the computer." },
      { key:"joystick", name:"Joystick", kind:"input",
        info:"A stick you tilt in any direction to control movement, mostly in games and flight simulators. The buttons on it are pressed to fire or jump." },
      { key:"tablet", name:"Graphics tablet", kind:"input",
        info:"A flat pad you draw on with a special pen. It senses where the pen touches and how hard you press, so artists can draw straight into the computer." },
      { key:"monitor", name:"Monitor", kind:"output",
        info:"Shows pictures, words and video from the computer. The screen is made of millions of tiny dots called pixels, which light up in different colours." },
      { key:"speakers", name:"Speakers", kind:"output",
        info:"Turn the computer's sound back into sound waves by making a cone inside vibrate. Everyone in the room can hear them." },
      { key:"headphones", name:"Headphones", kind:"output",
        info:"Play sound straight into your ears, so only you can hear it. A tiny speaker inside each ear cup vibrates to make the sound." },
      { key:"printer", name:"Printer", kind:"output",
        info:"Puts words and pictures from the computer onto paper, using ink or toner, so you have a copy you can hold and take away." },
      { key:"projector", name:"Projector", kind:"output",
        info:"Shines a very bright light through a picture to show the computer's screen much bigger, on a wall or a whiteboard, for a whole room to see." }
    ],
    /* Where the camera starts: the point it looks at, how far round (theta,
       0 is straight in front), how far over (phi, from straight above) and
       how far away. halfWidth is how much either side of the middle has to
       fit in at the start, which decides the distance on a narrow screen. */
    view: { target:[0, 0.92, -0.05], theta:0, phi:1.12, radius:2.7, halfWidth:1.75,
            min:0.9, max:6.5, phiMin:0.32, phiMax:1.42, thetaMax:0.95 },
    build: buildDesk
  };

  function buildDesk(T){
    const root = new T.Group();
    const items = {};
    const mat = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness:0.7, metalness:0.05 }, o || {}));
    const box = (w, h, d, m) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
    const cyl = (rt, rb, h, m, seg) => new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 24), m);
    const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
    const shade = (o) => { o.traverse(n => { if (n.isMesh){ n.castShadow = true; n.receiveShadow = true; } }); return o; };
    const item = (key) => { const g = new T.Group(); g.userData.key = key; items[key] = g; root.add(g); return g; };
    const TOP = 0.75;   // the desk's surface

    /* ---- the room ---- */
    const floor = new T.Mesh(new T.PlaneGeometry(9, 6), mat(0xC9B79C, { roughness:0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    root.add(floor);
    const wall = new T.Mesh(new T.PlaneGeometry(9, 3.2), mat(0xE6E9EE, { roughness:0.95 }));
    at(wall, 0, 1.6, -0.62); wall.receiveShadow = true;
    root.add(wall);
    const skirting = at(box(9, 0.08, 0.02, mat(0xFFFFFF)), 0, 0.04, -0.6);
    root.add(skirting);
    /* a poster on the wall: something to look at, not to click */
    const poster = new T.Mesh(new T.PlaneGeometry(0.42, 0.56), new T.MeshStandardMaterial({ roughness:0.8,
      map: canvasTex(T, 256, 340, (c, w, h) => {
        c.fillStyle = "#2F6BAE"; c.fillRect(0, 0, w, h);
        c.fillStyle = "#FFFFFF"; c.font = "bold 30px sans-serif"; c.textAlign = "center";
        c.fillText("INPUT", w / 2, 70); c.fillText("PROCESS", w / 2, 175); c.fillText("OUTPUT", w / 2, 280);
        c.strokeStyle = "#F2B705"; c.lineWidth = 8;
        [[95, 125], [200, 230]].forEach(([a, b]) => { c.beginPath(); c.moveTo(w / 2, a); c.lineTo(w / 2, b); c.stroke();
          c.beginPath(); c.moveTo(w / 2 - 14, b - 14); c.lineTo(w / 2, b); c.lineTo(w / 2 + 14, b - 14); c.stroke(); });
      }) }));
    at(poster, 0.95, 1.62, -0.61);
    root.add(poster);

    /* ---- the desk ---- */
    const wood = mat(0xB98A5E, { roughness:0.6 });
    const desk = new T.Group();
    desk.add(at(box(1.9, 0.04, 0.84, wood), 0, TOP - 0.02, 0));
    const legM = mat(0x55595F, { metalness:0.4, roughness:0.4 });
    [[-0.9, -0.36], [0.9, -0.36], [-0.9, 0.36], [0.9, 0.36]].forEach(([x, z]) => desk.add(at(box(0.05, TOP - 0.04, 0.05, legM), x, (TOP - 0.04) / 2, z)));
    root.add(shade(desk));
    /* the computer itself, under the desk: the box everything plugs into */
    const tower = new T.Group();
    tower.add(at(box(0.2, 0.44, 0.45, mat(0x2B2E34, { roughness:0.5 })), 0, 0.22, 0));
    tower.add(at(box(0.012, 0.012, 0.01, new T.MeshBasicMaterial({ color:0x5FBF95 })), 0.05, 0.4, 0.226));
    at(tower, 0.62, 0, -0.05);
    root.add(shade(tower));
    /* a cabinet on the right for the printer, a little table on the left
       for the projector */
    const cab = new T.Group();
    cab.add(at(box(0.58, 0.64, 0.56, mat(0xD9D4CC)), 0, 0.32, 0));
    cab.add(at(box(0.5, 0.012, 0.005, mat(0x9C968C)), 0, 0.42, 0.281));
    at(cab, 1.32, 0, -0.18);
    root.add(shade(cab));
    const side = new T.Group();
    side.add(at(cyl(0.22, 0.22, 0.03, wood), 0, 0.6, 0));
    side.add(at(cyl(0.025, 0.025, 0.58, legM), 0, 0.29, 0));
    side.add(at(cyl(0.16, 0.16, 0.02, legM), 0, 0.01, 0));
    at(side, -1.32, 0, -0.05);
    root.add(shade(side));

    /* ---- the monitor ---- */
    const mon = item("monitor");
    const black = mat(0x1E2024, { roughness:0.45 });
    mon.add(at(box(0.22, 0.012, 0.16, black), 0, 0.006, 0));
    mon.add(at(box(0.04, 0.2, 0.03, black), 0, 0.11, -0.02));
    mon.add(at(box(0.62, 0.38, 0.03, black), 0, 0.37, 0));
    const screen = new T.Mesh(new T.PlaneGeometry(0.585, 0.345), new T.MeshBasicMaterial({
      map: canvasTex(T, 512, 302, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#3C7DD9"); g.addColorStop(1, "#7A4FC9");
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = "rgba(255,255,255,.92)"; c.fillRect(60, 50, 250, 160);
        c.fillStyle = "#2F6BAE"; c.fillRect(60, 50, 250, 22);
        c.fillStyle = "#C9D6E8"; [90, 115, 140, 165].forEach(y => c.fillRect(80, y, 200 - (y % 3) * 20, 10));
        c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(340, 120, 120, 120);
        c.fillStyle = "#F2B705"; c.beginPath(); c.arc(400, 170, 30, 0, Math.PI * 2); c.fill();
        c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, h - 22, w, 22);
      }) }));
    at(screen, 0, 0.37, 0.0155);
    mon.add(screen);
    at(mon, 0, TOP, -0.2);
    shade(mon);

    /* ---- the webcam, clipped on top of the monitor ---- */
    const cam = item("webcam");
    cam.add(at(box(0.09, 0.03, 0.035, black), 0, 0.015, 0));
    const lens = at(cyl(0.011, 0.011, 0.01, mat(0x0B0C0E, { metalness:0.6, roughness:0.2 }), 20), 0, 0.015, 0.02);
    lens.rotation.x = Math.PI / 2; cam.add(lens);
    cam.add(at(box(0.006, 0.006, 0.004, new T.MeshBasicMaterial({ color:0x5FBF95 })), 0.03, 0.02, 0.0185));
    cam.add(at(box(0.05, 0.012, 0.05, black), 0, -0.006, -0.012));
    at(cam, 0, TOP + 0.56 + 0.012, -0.2);
    shade(cam);

    /* ---- speakers, one each side: one thing to find ---- */
    const spk = item("speakers");
    const spkM = mat(0x3A3D44, { roughness:0.55 });
    const coneM = mat(0x151619, { roughness:0.9 });
    [-0.46, 0.46].forEach(x => {
      const one = new T.Group();
      one.add(at(box(0.13, 0.24, 0.14, spkM), 0, 0.12, 0));
      [[0.16, 0.042], [0.06, 0.022]].forEach(([y, r]) => {
        const c = at(cyl(r, r, 0.01, coneM, 24), 0, y, 0.071); c.rotation.x = Math.PI / 2; one.add(c);
      });
      one.rotation.y = x < 0 ? 0.18 : -0.18;
      spk.add(at(one, x, 0, 0));
    });
    at(spk, 0, TOP, -0.2);
    shade(spk);

    /* ---- keyboard ---- */
    const kb = item("keyboard");
    const keyTop = canvasTex(T, 512, 176, (c, w, h) => {
      c.fillStyle = "#2B2E34"; c.fillRect(0, 0, w, h);
      const rows = [14, 14, 13, 12], kw = 31;
      rows.forEach((n, r) => { for (let i = 0; i < n; i++){
        c.fillStyle = "#E9EBEF"; c.fillRect(12 + i * (kw + 4) + r * 9, 12 + r * 33, kw, 28);
      } });
      c.fillStyle = "#E9EBEF"; c.fillRect(130, 12 + 4 * 33, 200, 26);
    });
    const kbSide = mat(0x2B2E34, { roughness:0.5 });
    kb.add(at(new T.Mesh(new T.BoxGeometry(0.45, 0.022, 0.155),
      [kbSide, kbSide, new T.MeshStandardMaterial({ map:keyTop, roughness:0.6 }), kbSide, kbSide, kbSide]), 0, 0.011, 0));
    at(kb, -0.02, TOP, 0.14);
    kb.rotation.x = 0.04;
    shade(kb);

    /* ---- mouse, on its mat. The mat is the desk's, not the mouse's: it
       must not light up or count as a click on the mouse. ---- */
    const pad = at(box(0.22, 0.004, 0.19, mat(0x2F6BAE, { roughness:0.95 })), 0.34, TOP + 0.002, 0.15);
    pad.receiveShadow = true;
    root.add(pad);
    const mouse = item("mouse");
    const body = new T.Mesh(new T.SphereGeometry(0.04, 24, 16), mat(0xEDEFF2, { roughness:0.35 }));
    body.scale.set(0.8, 0.45, 1.25);
    mouse.add(at(body, 0, 0.012, 0));
    mouse.add(at(box(0.004, 0.01, 0.03, mat(0x9AA0A8)), 0, 0.03, -0.025));
    at(mouse, 0.34, TOP + 0.004, 0.15);
    shade(mouse);

    /* ---- microphone on a little stand ---- */
    const mic = item("microphone");
    const metal = mat(0x8E949C, { metalness:0.7, roughness:0.3 });
    mic.add(at(cyl(0.05, 0.055, 0.015, black), 0, 0.0075, 0));
    mic.add(at(cyl(0.007, 0.007, 0.14, metal, 12), 0, 0.085, 0));
    mic.add(at(cyl(0.022, 0.018, 0.07, black), 0, 0.19, 0));
    const grille = new T.Mesh(new T.SphereGeometry(0.026, 20, 14), mat(0x9AA0A8, { metalness:0.6, roughness:0.45 }));
    mic.add(at(grille, 0, 0.235, 0));
    at(mic, -0.33, TOP, 0.0);
    mic.rotation.z = 0.1;
    shade(mic);

    /* ---- graphics tablet and its pen ---- */
    const tab = item("tablet");
    tab.add(at(box(0.32, 0.012, 0.22, black), 0, 0.006, 0));
    tab.add(at(box(0.25, 0.002, 0.16, mat(0x3A3D44, { roughness:0.3 })), 0.02, 0.013, 0));
    tab.add(at(box(0.02, 0.003, 0.02, mat(0x5A5E66)), -0.135, 0.013, -0.06));
    tab.add(at(box(0.02, 0.003, 0.02, mat(0x5A5E66)), -0.135, 0.013, -0.02));
    const pen = new T.Group();
    pen.add(at(cyl(0.0055, 0.0055, 0.15, mat(0x2F6BAE, { roughness:0.4 }), 12), 0, 0, 0));
    pen.add(at(new T.Mesh(new T.ConeGeometry(0.0055, 0.02, 12), black), 0, -0.085, 0));
    pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.5;
    tab.add(at(pen, 0.03, 0.022, 0.03));
    at(tab, -0.6, TOP, 0.13);
    tab.rotation.y = 0.12;
    shade(tab);

    /* ---- joystick ---- */
    const joy = item("joystick");
    joy.add(at(box(0.12, 0.035, 0.13, black), 0, 0.0175, 0));
    joy.add(at(cyl(0.03, 0.035, 0.02, mat(0x3A3D44)), 0, 0.045, 0));
    const stick = new T.Group();
    stick.add(at(cyl(0.008, 0.009, 0.12, metal, 12), 0, 0.06, 0));
    stick.add(at(new T.Mesh(new T.SphereGeometry(0.02, 18, 12), mat(0xCF1111, { roughness:0.35 })), 0, 0.125, 0));
    stick.rotation.z = -0.18; stick.rotation.x = 0.12;
    joy.add(at(stick, 0, 0.05, 0));
    [[0.038, 0.045], [0.038, 0.012]].forEach(([x, z]) => joy.add(at(cyl(0.01, 0.01, 0.012, mat(0xF2B705, { roughness:0.4 }), 14), x, 0.04, z)));
    at(joy, -0.74, TOP, -0.16);
    joy.rotation.y = 0.3;
    shade(joy);

    /* ---- scanner, lid down ---- */
    const scan = item("scanner");
    scan.add(at(box(0.3, 0.05, 0.38, mat(0xD9DCE1, { roughness:0.45 })), 0, 0.025, 0));
    scan.add(at(box(0.3, 0.014, 0.38, mat(0xBFC3CA, { roughness:0.45 })), 0, 0.057, 0));
    scan.add(at(box(0.06, 0.004, 0.012, new T.MeshBasicMaterial({ color:0x5FBF95 })), 0.09, 0.03, 0.191));
    at(scan, 0.72, TOP, -0.08);
    scan.rotation.y = -0.1;
    shade(scan);

    /* ---- headphones lying on the desk ---- */
    const hp = item("headphones");
    const hpM = mat(0x2F3136, { roughness:0.5 });
    const band = new T.Mesh(new T.TorusGeometry(0.085, 0.009, 10, 32, Math.PI), hpM);
    band.rotation.x = -Math.PI / 2 + 0.25;
    hp.add(at(band, 0, 0.03, 0));
    [-0.085, 0.085].forEach(x => {
      const cup = at(cyl(0.042, 0.042, 0.035, mat(0xCF1111, { roughness:0.5 }), 24), x, 0.022, 0.01);
      hp.add(cup);
      hp.add(at(cyl(0.035, 0.035, 0.008, mat(0x111214, { roughness:0.95 }), 24), x, 0.043, 0.01));
    });
    at(hp, 0.67, TOP, 0.28);
    hp.rotation.y = -0.35;
    shade(hp);

    /* ---- printer on the cabinet ---- */
    const pr = item("printer");
    const prM = mat(0xF1F2F4, { roughness:0.45 });
    pr.add(at(box(0.44, 0.19, 0.34, prM), 0, 0.095, 0));
    pr.add(at(box(0.3, 0.012, 0.11, mat(0x3A3D44)), 0, 0.07, 0.2));
    pr.add(at(box(0.21, 0.002, 0.15, mat(0xFFFFFF, { roughness:0.9 })), 0, 0.078, 0.2));
    pr.add(at(box(0.27, 0.06, 0.012, mat(0xFFFFFF, { roughness:0.9 })), 0, 0.22, -0.13));
    pr.add(at(box(0.1, 0.03, 0.004, mat(0x3A3D44)), 0.14, 0.17, 0.171));
    at(pr, 1.32, 0.64, -0.2);
    pr.rotation.y = -0.25;
    shade(pr);

    /* ---- projector, and what it throws on the wall ---- */
    const pj = item("projector");
    pj.add(at(box(0.27, 0.09, 0.22, mat(0xEDEFF2, { roughness:0.4 })), 0, 0.045, 0));
    const pjLens = at(cyl(0.032, 0.032, 0.03, mat(0x111214, { metalness:0.5, roughness:0.2 }), 24), 0.06, 0.045, -0.12);
    pjLens.rotation.x = Math.PI / 2; pj.add(pjLens);
    [-0.08, 0.08].forEach(x => pj.add(at(cyl(0.012, 0.012, 0.012, black, 12), x, -0.004, 0.07)));
    at(pj, -1.32, 0.615, 0.02);
    pj.rotation.y = 0.12;
    shade(pj);
    const shown = new T.Mesh(new T.PlaneGeometry(0.78, 0.5), new T.MeshBasicMaterial({
      map: canvasTex(T, 390, 250, (c, w, h) => {
        c.fillStyle = "#F7F8FA"; c.fillRect(0, 0, w, h);
        c.fillStyle = "#2F6BAE"; c.fillRect(0, 0, w, 44);
        c.fillStyle = "#FFFFFF"; c.font = "bold 22px sans-serif"; c.fillText("Year 7 Computing", 16, 30);
        c.fillStyle = "#1D1D1B"; c.font = "18px sans-serif";
        ["Input", "Process", "Output"].forEach((s, i) => { c.fillStyle = ["#2E7D5B", "#F2B705", "#CF1111"][i];
          c.fillRect(24 + i * 120, 90, 100, 70); c.fillStyle = "#FFFFFF"; c.fillText(s, 36 + i * 120, 132); });
      }) }));
    at(shown, -1.22, 1.45, -0.605);
    root.add(shown);
    /* the beam: a faint pyramid from the lens to the corners of the picture */
    const lensAt = new T.Vector3(-1.32 + 0.06, 0.66, 0.02 - 0.12);
    const tip = new T.Vector3(-1.22, 1.45, -0.605);
    const len = lensAt.distanceTo(tip);
    const beam = new T.Mesh(new T.ConeGeometry(0.47, len, 4, 1, true),
      new T.MeshBasicMaterial({ color:0xFFF6C8, transparent:true, opacity:0.12, depthWrite:false, side:T.DoubleSide }));
    beam.position.copy(lensAt).add(tip).multiplyScalar(0.5);
    beam.lookAt(tip);
    beam.rotateX(-Math.PI / 2);
    beam.rotateY(Math.PI / 4);
    beam.scale.set(1, 1, 0.64);
    root.add(beam);

    /* ---- a mug and a plant, so it looks like somebody works here ---- */
    const mug = new T.Group();
    mug.add(at(cyl(0.035, 0.032, 0.09, mat(0xF2B705, { roughness:0.5 })), 0, 0.045, 0));
    const handle = new T.Mesh(new T.TorusGeometry(0.022, 0.006, 8, 16), mat(0xF2B705, { roughness:0.5 }));
    mug.add(at(handle, 0.038, 0.048, 0));
    at(mug, 0.24, TOP, -0.02);
    root.add(shade(mug));
    const plant = new T.Group();
    plant.add(at(cyl(0.07, 0.055, 0.12, mat(0xC0643A)), 0, 0.06, 0));
    const leafM = mat(0x3F8F5A, { roughness:0.8 });
    [[0, 0.2, 0, 0.09], [0.05, 0.17, 0.03, 0.06], [-0.05, 0.16, -0.02, 0.065], [0.01, 0.25, -0.03, 0.06]].forEach(([x, y, z, r]) =>
      plant.add(at(new T.Mesh(new T.SphereGeometry(r, 10, 8), leafM), x, y, z)));
    at(plant, 1.48, 0.64, 0.03);
    root.add(shade(plant));

    return { root, items };
  }

  /* The items as this lesson has them: the scene's own, with anything the
     teacher changed laid over the top, and anything they left out gone. */
  function itemsOf(b){
    const sc = SCENES[b && b.scene] || SCENES.desk;
    const own = Array.isArray(b && b.items) ? b.items : [];
    return sc.items.map(d => {
      const o = own.find(x => x && x.key === d.key) || {};
      return { key: d.key,
               name: String(o.name || "").trim() || d.name,
               info: String(o.info || "").trim() || d.info,
               kind: o.kind === "input" || o.kind === "output" ? o.kind : d.kind,
               off: o.off === true };
    }).filter(x => !x.off);
  }

  /* ---------------- the 3D view ---------------- */

  /* Everything that needs Three. Made when the stage first has a size, and
     thrown away (giving the graphics context back: a browser allows only a
     handful at once) when the task leaves the page. Coming back makes it
     again. */
  function makeView(T, stage, canvas, sc, keys, hooks){
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias:true, powerPreference:"low-power" });
    } catch (e){ return null; }
    if (!renderer.getContext()) return null;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    scene.background = new T.Color(0xDCE3EC);
    scene.add(new T.HemisphereLight(0xFFFFFF, 0xB8A58C, 1.6));
    const sun = new T.DirectionalLight(0xFFFFFF, 1.9);
    sun.position.set(1.6, 3.2, 2.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left:-2.2, right:2.2, top:2, bottom:-1, near:0.5, far:8 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.01;
    scene.add(sun);

    const built = sc.build(T);
    scene.add(built.root);
    const camera = new T.PerspectiveCamera(42, 1, 0.05, 30);

    /* Each thing gets an invisible box a little bigger than itself to be
       clicked by, never smaller than a fingertip at the usual distance:
       the webcam and the microphone are too small to hit otherwise. */
    const hits = [];
    const things = {};
    built.root.updateMatrixWorld(true);
    keys.forEach(key => {
      const g = built.items[key];
      if (!g) return;
      const bb = new T.Box3().setFromObject(g);
      const size = bb.getSize(new T.Vector3()), mid = bb.getCenter(new T.Vector3());
      const MIN = 0.11, PAD = 0.03;
      const hit = new T.Mesh(new T.BoxGeometry(Math.max(size.x + PAD, MIN), Math.max(size.y + PAD, MIN), Math.max(size.z + PAD, MIN)),
                             new T.MeshBasicMaterial({ visible:false }));
      hit.position.copy(mid);
      hit.userData.key = key;
      scene.add(hit);
      hits.push(hit);
      const mats = [];
      g.traverse(n => { if (n.isMesh && n.material && n.material.emissive) mats.push(n.material); });
      /* a tick above it once found */
      const tick = new T.Sprite(new T.SpriteMaterial({ map: tickTex(T), depthTest:false, transparent:true }));
      tick.scale.set(0.055, 0.055, 1);
      tick.position.set(mid.x, bb.max.y + 0.05, mid.z);
      tick.renderOrder = 10;
      tick.visible = false;
      scene.add(tick);
      things[key] = { group:g, mats, mid, top:bb.max.y, tick, size:Math.max(size.x, size.y, size.z) };
    });
    /* A yellow arrow bobbing over the one Help me find one picked out: a
       glow alone is lost on anything white, like the mouse. */
    const arrow = new T.Sprite(new T.SpriteMaterial({ depthTest:false, transparent:true,
      map: canvasTex(T, 64, 80, (c) => {
        c.fillStyle = "#F2B705"; c.strokeStyle = "#3B2A00"; c.lineWidth = 4; c.lineJoin = "round";
        c.beginPath(); c.moveTo(20, 6); c.lineTo(44, 6); c.lineTo(44, 40); c.lineTo(58, 40); c.lineTo(32, 74);
        c.lineTo(6, 40); c.lineTo(20, 40); c.closePath(); c.fill(); c.stroke();
      }) }));
    arrow.scale.set(0.07, 0.0875, 1);
    arrow.renderOrder = 11;
    arrow.visible = false;
    scene.add(arrow);
    /* the things in the scene nobody can click (left out of this lesson) */
    Object.keys(built.items).forEach(k => { if (!things[k]) built.items[k].userData.key = null; });

    /* ---- the camera, round a point ---- */
    const V = sc.view;
    const cam = { target: new T.Vector3().fromArray(V.target), theta:V.theta, phi:V.phi, radius:V.radius };
    let home = null;
    /* never further out than a little beyond the starting view: right out
       at the scene's own limit the desk is a speck in the middle */
    let maxR = V.max;
    let fly = null;              // { from, to, start, ms }
    const homeView = () => {
      const aspect = Math.max(0.3, canvas.clientWidth / Math.max(1, canvas.clientHeight));
      const halfH = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
      /* far enough back that halfWidth fits either side on this shape of screen */
      const r = Math.min(V.max, Math.max(V.radius, V.halfWidth / (halfH * aspect) * 1.05));
      return { target: new T.Vector3().fromArray(V.target), theta:V.theta, phi:V.phi, radius:r };
    };
    const place = () => {
      const s = Math.sin(cam.phi);
      camera.position.set(cam.target.x + cam.radius * s * Math.sin(cam.theta),
                          cam.target.y + cam.radius * Math.cos(cam.phi),
                          cam.target.z + cam.radius * s * Math.cos(cam.theta));
      camera.lookAt(cam.target);
    };
    const clamp = () => {
      cam.phi = Math.max(V.phiMin, Math.min(V.phiMax, cam.phi));
      cam.theta = Math.max(-V.thetaMax, Math.min(V.thetaMax, cam.theta));
      cam.radius = Math.max(V.min, Math.min(maxR, cam.radius));
    };
    const flyTo = (to, ms) => {
      if (calm()) ms = 0;
      fly = { from: { target: cam.target.clone(), theta:cam.theta, phi:cam.phi, radius:cam.radius }, to, start: performance.now(), ms: ms || 650 };
      ask();
    };
    const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    /* The card about a thing sits over one corner of the view, so while it
       is open the picture is slid over to put the thing in the space that
       is left: to the right of a card on the bottom left, or under a card
       across the top on a phone (the same 640px as style.css). */
    const slide = { x:0.5, y:0.5, toX:0.5, toY:0.5 };
    const aim = (open) => {
      const phone = window.matchMedia && matchMedia("(max-width:640px)").matches;
      slide.toX = open && !phone ? 0.69 : 0.5;
      slide.toY = open ? (phone ? 0.82 : 0.42) : 0.5;
      ask();
    };
    const lens = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (Math.abs(slide.x - 0.5) < 1e-3 && Math.abs(slide.y - 0.5) < 1e-3) camera.clearViewOffset();
      else camera.setViewOffset(w, h, -(slide.x - 0.5) * w, -(slide.y - 0.5) * h, w, h);
    };

    /* ---- highlighting ---- */
    let hover = null, chosen = null, glowKey = null, glowStart = 0, shownFound = [];
    const paint = () => {
      const now = performance.now();
      Object.keys(things).forEach(k => {
        const t = things[k];
        let c = 0x000000, i = 0;
        if (k === chosen){ c = 0x2F6BAE; i = 0.45; }
        else if (k === hover){ c = 0x2F6BAE; i = 0.28; }
        else if (k === glowKey){ c = 0xF2B705; i = 0.25 + 0.25 * Math.sin((now - glowStart) / 180); }
        t.mats.forEach(m => { m.emissive.setHex(c); m.emissiveIntensity = i; });
      });
      const g = glowKey && things[glowKey];
      arrow.visible = !!g;
      if (g){
        arrow.position.set(g.mid.x, g.top + 0.1 + 0.02 * Math.sin((now - glowStart) / 220), g.mid.z);
      }
    };

    /* ---- drawing, only when something changed ---- */
    let queued = false, dead = false;
    function ask(){ if (!queued && !dead){ queued = true; requestAnimationFrame(frame); } }
    function frame(){
      queued = false;
      if (dead) return;
      if (fly){
        const t = fly.ms ? Math.min(1, (performance.now() - fly.start) / fly.ms) : 1, e = ease(t);
        cam.target.lerpVectors(fly.from.target, fly.to.target, e);
        cam.theta = fly.from.theta + (fly.to.theta - fly.from.theta) * e;
        cam.phi = fly.from.phi + (fly.to.phi - fly.from.phi) * e;
        cam.radius = fly.from.radius + (fly.to.radius - fly.from.radius) * e;
        if (t >= 1) fly = null;
      }
      const k = calm() ? 1 : 0.18;
      slide.x += (slide.toX - slide.x) * k; slide.y += (slide.toY - slide.y) * k;
      const sliding = Math.abs(slide.toX - slide.x) > 1e-3 || Math.abs(slide.toY - slide.y) > 1e-3;
      if (!sliding){ slide.x = slide.toX; slide.y = slide.toY; }
      clamp(); place(); paint(); lens();
      renderer.render(scene, camera);
      if (fly || glowKey || sliding) ask();
    }
    function resize(){
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const was = home;
      home = homeView();
      maxR = Math.min(V.max, home.radius * 1.3);
      /* the first size, or still sitting at the old starting view: take the new one */
      if (!was || (!fly && Math.abs(cam.radius - was.radius) < 1e-3 && cam.target.distanceTo(was.target) < 1e-3)){
        cam.target.copy(home.target); cam.theta = home.theta; cam.phi = home.phi; cam.radius = home.radius;
      }
      ask();
    }

    /* ---- what is under the pointer ---- */
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const keyAt = (cx, cy) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const got = ray.intersectObjects(hits, false);
      return got.length ? got[0].object.userData.key : null;
    };

    /* Turning, zooming and clicking. One finger or the mouse turns; two
       fingers pinch; a press that hardly moved is a click. */
    const downs = new Map();
    let drag = null, pinch = 0;
    const onDown = (e) => {
      canvas.focus({ preventScroll:true });
      downs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      try { canvas.setPointerCapture(e.pointerId); } catch (err){}
      if (downs.size === 1) drag = { x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, moved:false };
      else { drag = null; pinch = spread(); }
      fly = null;
      hooks.touched();
    };
    const spread = () => { const p = Array.from(downs.values()); return p.length < 2 ? 0 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
    const onMove = (e) => {
      if (downs.has(e.pointerId)) downs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if (downs.size >= 2){
        const d = spread();
        if (pinch && d){ cam.radius *= pinch / d; ask(); }
        pinch = d;
        return;
      }
      if (drag){
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
        if (drag.moved){
          cam.theta -= dx * 0.0065;
          cam.phi -= dy * 0.0055;
          stage.classList.add("x3d-turning");
          ask();
        }
        drag.x = e.clientX; drag.y = e.clientY;
        return;
      }
      if (e.pointerType === "mouse"){
        const k = keyAt(e.clientX, e.clientY);
        if (k !== hover){ hover = k; canvas.style.cursor = k ? "pointer" : "grab"; ask(); }
      }
    };
    const onUp = (e) => {
      const was = drag;
      downs.delete(e.pointerId);
      if (downs.size < 2) pinch = 0;
      if (!downs.size){
        drag = null;
        stage.classList.remove("x3d-turning");
        if (was && !was.moved){
          const k = keyAt(e.clientX, e.clientY);
          if (k) hooks.pick(k);
        }
      }
    };
    const onLeave = () => { if (hover){ hover = null; ask(); } };
    /* The wheel zooms only once they have clicked into the desk. Scrolling
       down a lesson with the pointer passing over it zoomed the desk right
       out instead of moving the page. Even then it gives way to the page
       once it cannot zoom any further that way. */
    const onWheel = (e) => {
      if (document.activeElement !== canvas) return;
      const r = cam.radius * Math.exp(e.deltaY * 0.0012);
      if ((e.deltaY > 0 && cam.radius >= maxR - 1e-3) || (e.deltaY < 0 && cam.radius <= V.min + 1e-3)) return;
      e.preventDefault();
      fly = null;
      cam.radius = r;
      ask();
      hooks.touched();
    };
    const onKey = (e) => {
      const step = { ArrowLeft:[0.12, 0], ArrowRight:[-0.12, 0], ArrowUp:[0, 0.08], ArrowDown:[0, -0.08] }[e.key];
      if (step){ e.preventDefault(); fly = null; cam.theta += step[0]; cam.phi += step[1]; ask(); hooks.touched(); return; }
      if (e.key === "+" || e.key === "="){ e.preventDefault(); zoom(0.85); return; }
      if (e.key === "-" || e.key === "_"){ e.preventDefault(); zoom(1 / 0.85); return; }
      if ((e.key === "Enter" || e.key === " ") && glowKey){ e.preventDefault(); hooks.pick(glowKey); }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive:false });
    canvas.addEventListener("keydown", onKey);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); hooks.lost(); });

    function zoom(f){ fly = null; cam.radius *= f; ask(); hooks.touched(); }
    /* Close enough to see it properly, from roughly where they already are. */
    function look(key){
      const t = things[key];
      if (!t) return;
      const r = Math.max(V.min, Math.min(1.5, 0.55 + t.size * 2.2));
      flyTo({ target: t.mid.clone(), theta: Math.max(-V.thetaMax, Math.min(V.thetaMax, cam.theta)),
              phi: Math.max(V.phiMin + 0.1, Math.min(1.2, cam.phi)), radius: r });
    }
    resize();
    return {
      resize,
      zoom,
      look,
      home(){ flyTo(homeView()); },
      choose(k){ chosen = k; aim(!!k); },
      glow(k){ glowKey = k; glowStart = performance.now(); this.ticks(shownFound); },
      ticks(found){ shownFound = found; Object.keys(things).forEach(k => { things[k].tick.visible = found.indexOf(k) >= 0 && k !== glowKey; }); ask(); },
      dispose(){
        dead = true;
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        canvas.removeEventListener("pointerleave", onLeave);
        canvas.removeEventListener("wheel", onWheel);
        canvas.removeEventListener("keydown", onKey);
        scene.traverse(n => {
          if (n.geometry) n.geometry.dispose();
          const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
          ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
        });
        renderer.dispose();
        try { renderer.forceContextLoss(); } catch (e){}
      }
    };
  }

  let tickCache = null;
  function tickTex(T){
    if (tickCache) return tickCache;
    tickCache = canvasTex(T, 64, 64, (c) => {
      c.fillStyle = "#2E7D5B"; c.beginPath(); c.arc(32, 32, 28, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#FFFFFF"; c.lineWidth = 4; c.stroke();
      c.lineWidth = 7; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath(); c.moveTo(19, 33); c.lineTo(28, 42); c.lineTo(45, 23); c.stroke();
    });
    return tickCache;
  }

  /* ---------------- the task ---------------- */

  window.rExplore3d = function(b, ctx){
    ctx = ctx || {};
    const sc = SCENES[b.scene] || SCENES.desk;
    const list = itemsOf(b);
    const byKey = {};
    list.forEach(x => { byKey[x.key] = x; });
    const sort = b.sort !== false;
    const usedFor = sort && b.usedFor !== false;
    const COLS = [["input", "Input devices"], ["output", "Output devices"]];

    let found = [], put = {}, used = {}, touched = false;
    let view = null, starting = false, broken = false, open = null;

    const s = make("section", "x3d");
    const stage = make("div", "x3d-stage");
    const canvas = make("canvas", "x3d-canvas");
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", "A computer desk in 3D. Drag or use the arrow keys to look around, and click on a device to find out about it. Help me find one picks one out for you, then press Enter.");
    stage.appendChild(canvas);

    const hud = make("div", "x3d-hud");
    const counter = make("span", "x3d-count");
    hud.appendChild(counter);
    stage.appendChild(hud);

    const tools = make("div", "x3d-tools");
    const helpBtn = iconBtn("x3d-tool", "search", "Help me find one");
    const zoomIn = iconBtn("x3d-tool x3d-zoom", "plus", "", "Zoom in");
    const zoomOut = make("button", "x3d-tool x3d-zoom", "\u2212");
    zoomOut.type = "button"; zoomOut.title = "Zoom out"; zoomOut.setAttribute("aria-label", "Zoom out");
    const resetBtn = iconBtn("x3d-tool x3d-reset", "refresh", "Reset view", "Reset view");
    [helpBtn, zoomIn, zoomOut, resetBtn].forEach(x => tools.appendChild(x));
    stage.appendChild(tools);

    const hint = make("div", "x3d-hint", "Drag to look around. Click on a device to find out what it does.");
    stage.appendChild(hint);
    const loading = make("div", "x3d-loading", "Setting out the desk\u2026");
    stage.appendChild(loading);

    const card = make("div", "x3d-card");
    card.hidden = true;
    card.setAttribute("aria-live", "polite");
    const cardHead = make("div", "x3d-card-head");
    const cardName = make("h4", "x3d-card-name");
    const cardClose = iconBtn("x3d-card-close", "close", "", "Close");
    cardHead.appendChild(cardName); cardHead.appendChild(cardClose);
    card.appendChild(cardHead);
    /* Two steps in the one card: what it is, then, after Understood, what
       they make of it. Answering there, with the words just read, is the
       point: the table underneath fills itself from it, and can still be
       changed by hand. */
    const about = make("div", "x3d-pane");
    const cardText = make("p", "x3d-card-text");
    const gotIt = make("button", "btn-primary x3d-gotit", "Understood");
    gotIt.type = "button";
    about.appendChild(cardText);
    about.appendChild(gotIt);
    card.appendChild(about);
    const ask = make("div", "x3d-pane");
    ask.hidden = true;
    const kinds = {};
    if (sort){
      ask.appendChild(make("p", "x3d-ask", "Is it an input or an output device?"));
      const row = make("div", "x3d-kinds");
      COLS.forEach(([kind]) => {
        const k = make("button", "x3d-kind", kind === "input" ? "Input" : "Output");
        k.type = "button";
        k.setAttribute("aria-pressed", "false");
        k.addEventListener("click", () => { if (!open) return; put[open] = kind; changed(); paintAsk(); paintSort(); });
        kinds[kind] = k;
        row.appendChild(k);
      });
      ask.appendChild(row);
    }
    let askUsed = null;
    if (usedFor){
      const lab = make("label", "x3d-ask", "What might this be used for?");
      askUsed = make("textarea", "x3d-used x3d-card-used");
      askUsed.rows = 2;
      askUsed.maxLength = USED_MAX;
      askUsed.placeholder = "For example, at home, at school or in a job";
      const id = "x3d-used-" + Math.random().toString(36).slice(2, 8);
      askUsed.id = id; lab.htmlFor = id;
      askUsed.addEventListener("input", () => { if (!open) return; used[open] = askUsed.value.slice(0, USED_MAX); changed(); paintSort(); });
      ask.appendChild(lab);
      ask.appendChild(askUsed);
    }
    const askNote = make("p", "x3d-card-note");
    askNote.hidden = true;
    ask.appendChild(askNote);
    const askBtns = make("div", "x3d-card-btns");
    const backBtn = make("button", "btn-ghost", "← Back");
    backBtn.type = "button";
    backBtn.title = "Read about it again";
    const addBtn = make("button", "btn-primary", "Add to my table");
    addBtn.type = "button";
    askBtns.appendChild(backBtn); askBtns.appendChild(addBtn);
    ask.appendChild(askBtns);
    card.appendChild(ask);
    stage.appendChild(card);
    s.appendChild(stage);

    /* the list of buttons for a computer that cannot draw 3D */
    const flat = make("div", "x3d-flat");
    flat.hidden = true;
    s.appendChild(flat);

    /* ---- the sorting table ---- */
    let tray = null, trayList = null, cols = {}, picked = null;
    if (sort){
      const sortBox = make("div", "x3d-sort");
      tray = make("div", "x3d-tray");
      tray.dataset.kind = "";
      const th = make("div", "x3d-tray-head");
      th.appendChild(make("b", "", "Devices you have found"));
      th.appendChild(make("span", "x3d-tray-help", "Devices you have not added yet. Drag one into the table, or tap it and then tap where it goes."));
      tray.appendChild(th);
      trayList = make("div", "x3d-tray-list");
      tray.appendChild(trayList);
      sortBox.appendChild(tray);
      const table = make("div", "x3d-cols");
      COLS.forEach(([kind, label]) => {
        const col = make("div", "x3d-col");
        col.dataset.kind = kind;
        col.appendChild(make("div", "x3d-col-head", label));
        const rows = make("div", "x3d-rows");
        col.appendChild(rows);
        col.addEventListener("click", (e) => {
          if (!picked || e.target.closest(".x3d-row")) return;
          move(picked, kind);
        });
        cols[kind] = { col, rows };
        table.appendChild(col);
      });
      sortBox.appendChild(table);
      s.appendChild(sortBox);
      tray.addEventListener("click", (e) => {
        if (!picked || e.target.closest(".x3d-chip")) return;
        move(picked, "");
      });
    }

    const changed = () => { touched = true; if (ctx.changed) ctx.changed(); };
    const unfound = () => list.filter(x => found.indexOf(x.key) < 0);

    function paintCount(){
      const n = found.length, of = list.length;
      counter.textContent = n >= of ? "Found all " + of + "!" : "Found " + n + " of " + of;
      counter.classList.toggle("x3d-all", n >= of);
      helpBtn.disabled = n >= of;
    }

    function paintAsk(){
      if (!open) return;
      COLS.forEach(([kind]) => {
        const k = kinds[kind];
        if (!k) return;
        k.classList.toggle("on", put[open] === kind);
        k.setAttribute("aria-pressed", put[open] === kind ? "true" : "false");
      });
      if (put[open]) askNote.hidden = true;
    }
    function step(which){
      about.hidden = which !== "about";
      ask.hidden = which !== "ask";
      askNote.hidden = true;
      if (which === "ask"){
        paintAsk();
        if (askUsed) askUsed.value = used[open] || "";
        const first = kinds.input || askUsed;
        if (first) first.focus({ preventScroll:true });
      }
    }
    function show(key){
      const it = byKey[key];
      if (!it) return;
      open = key;
      cardName.textContent = it.name;
      cardText.textContent = it.info;
      step("about");
      card.hidden = false;
      if (view){ view.choose(key); view.look(key); }
      flat.querySelectorAll(".x3d-flat-btn").forEach(x => x.classList.toggle("on", x.dataset.key === key));
    }
    function shut(){
      open = null;
      card.hidden = true;
      if (view) view.choose(null);
      flat.querySelectorAll(".x3d-flat-btn.on").forEach(x => x.classList.remove("on"));
    }
    function pick(key){
      if (!byKey[key]) return;
      const fresh = found.indexOf(key) < 0;
      if (fresh){ found.push(key); changed(); paintAll(); }
      if (view) view.glow(null);
      if (!broken) hint.classList.add("x3d-gone");
      show(key);
    }
    /* With no table there is nothing to ask, so Understood just closes it. */
    gotIt.addEventListener("click", () => { if (sort) step("ask"); else shut(); });
    backBtn.addEventListener("click", () => step("about"));
    let toldTimer = 0;
    addBtn.addEventListener("click", () => {
      if (!open) return;
      if (sort && !put[open]){
        askNote.textContent = "Choose Input or Output first.";
        askNote.hidden = false;
        return;
      }
      const key = open, from = card.getBoundingClientRect();
      shut();
      clearTimeout(toldTimer);
      sendToTable(key, from);
    });

    /* Shows where the answer went: the name flies out of the card into its
       row, the page scrolling down to meet it, the row glows (the one glow
       for "here it is", from motion.js), and the page goes back up to the
       desk. Quick, so it never feels like waiting. */
    const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    function scroller(){
      for (let n = s.parentElement; n && n !== document.body; n = n.parentElement){
        const o = getComputedStyle(n).overflowY;
        if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight + 1) return n;
      }
      return document.scrollingElement || document.documentElement;
    }
    function glide(box, to, ms, done){
      const from = box.scrollTop, t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / ms);
        box.scrollTop = from + (to - from) * ease(t);
        if (t < 1) requestAnimationFrame(step); else if (done) done();
      };
      requestAnimationFrame(step);
    }
    function sendToTable(key, from){
      const row = cols[put[key]] && cols[put[key]].rows.querySelector('.x3d-row[data-key="' + key + '"]');
      if (!row) return;
      const glow = () => { if (window.hubMotion) window.hubMotion.glow(row); };
      if (calm()){ glow(); return; }
      const box = scroller();
      const isPage = box === document.scrollingElement || box === document.documentElement;
      const top = () => isPage ? 0 : box.getBoundingClientRect().top;
      const height = isPage ? window.innerHeight : box.clientHeight;
      const back = box.scrollTop;
      const r0 = row.getBoundingClientRect();
      const there = Math.max(0, back + (r0.top - top()) - height / 2 + r0.height / 2);
      const ghost = make("div", "x3d-ghost x3d-flying", byKey[key].name);
      document.body.appendChild(ghost);
      const sx = from.left + 40, sy = from.top + 24, MS = 520, t0 = performance.now();
      glide(box, there, MS);
      /* follows the row while the page is still moving under it */
      const fly = (now) => {
        const t = Math.min(1, (now - t0) / MS), e = ease(t);
        const chip = row.querySelector(".x3d-chip") || row;
        const r = chip.getBoundingClientRect();
        const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
        ghost.style.left = (sx + (tx - sx) * e) + "px";
        ghost.style.top = (sy + (ty - sy) * e - Math.sin(Math.PI * t) * 60) + "px";
        ghost.style.transform = "translate(-50%,-50%) scale(" + (1 + 0.15 * Math.sin(Math.PI * t)) + ")";
        if (t < 1){ requestAnimationFrame(fly); return; }
        ghost.remove();
        glow();
        /* if they start scrolling or typing in the meantime, leave them there */
        const stay = () => { clearTimeout(toldTimer); off(); };
        const off = () => ["wheel", "touchstart", "keydown"].forEach(ev => window.removeEventListener(ev, stay, true));
        ["wheel", "touchstart", "keydown"].forEach(ev => window.addEventListener(ev, stay, true));
        toldTimer = setTimeout(() => { off(); glide(box, back, 450); }, 650);
      };
      requestAnimationFrame(fly);
    }

    /* ---- the chips and rows ---- */
    function chip(key){
      const it = byKey[key];
      const c = make("button", "x3d-chip", it.name);
      c.type = "button";
      c.dataset.key = key;
      if (picked === key) c.classList.add("picked");
      c.addEventListener("pointerdown", (e) => startDrag(e, key, c));
      c.addEventListener("click", (e) => {
        e.stopPropagation();
        if (c.dataset.dragged){ delete c.dataset.dragged; return; }
        picked = picked === key ? null : key;
        paintSort();
      });
      return c;
    }
    function row(key){
      const r = make("div", "x3d-row");
      r.dataset.key = key;
      const top = make("div", "x3d-row-top");
      top.appendChild(chip(key));
      const back = iconBtn("x3d-back", "close", "", "Take it out of the table");
      back.addEventListener("click", () => move(key, ""));
      top.appendChild(back);
      r.appendChild(top);
      if (usedFor){
        const ta = make("textarea", "x3d-used");
        ta.rows = 2;
        ta.maxLength = USED_MAX;
        ta.placeholder = "What might this be used for?";
        ta.setAttribute("aria-label", "What might the " + byKey[key].name.toLowerCase() + " be used for?");
        ta.value = used[key] || "";
        ta.addEventListener("input", () => {
          used[key] = ta.value.slice(0, USED_MAX); changed();
          if (open === key && askUsed) askUsed.value = used[key];
        });
        r.appendChild(ta);
      }
      return r;
    }
    function move(key, kind){
      if (kind) put[key] = kind; else delete put[key];
      picked = null;
      changed();
      paintSort();
      if (open === key) paintAsk();
    }
    function paintSort(){
      if (!sort) return;
      trayList.innerHTML = "";
      const loose = found.filter(k => byKey[k] && !put[k]);
      loose.forEach(k => trayList.appendChild(chip(k)));
      if (!loose.length) trayList.appendChild(make("span", "x3d-empty",
        found.length >= list.length ? "Every device is in the table." : found.length ? "Nothing waiting here. Go and find another device on the desk." : "Devices you click on in the desk will appear here."));
      COLS.forEach(([kind]) => {
        const { col, rows } = cols[kind];
        /* the words being typed stay put: only redraw the rows that changed */
        const want = found.filter(k => put[k] === kind);
        const have = Array.from(rows.querySelectorAll(".x3d-row")).map(r => r.dataset.key);
        if (want.join() !== have.join() || !rows.firstChild){
          rows.innerHTML = "";
          want.forEach(k => rows.appendChild(row(k)));
          if (!want.length) rows.appendChild(make("span", "x3d-empty", "Drag a device here"));
        }
        rows.querySelectorAll(".x3d-row").forEach(r => {
          const ta = r.querySelector("textarea");
          if (ta && document.activeElement !== ta && ta.value !== (used[r.dataset.key] || "")) ta.value = used[r.dataset.key] || "";
        });
        rows.querySelectorAll(".x3d-chip").forEach(c => c.classList.toggle("picked", c.dataset.key === picked));
        col.classList.toggle("x3d-target", !!picked && put[picked] !== kind);
      });
      tray.classList.toggle("x3d-target", !!picked && !!put[picked]);
    }

    /* Dragging a chip with the mouse or a finger. A press that never moved
       is left to the click above, which picks it up to tap somewhere. */
    let dragging = null;
    function startDrag(e, key, from){
      if (e.button) return;
      const sx = e.clientX, sy = e.clientY;
      let ghost = null, over = null;
      const zoneAt = (x, y) => {
        const hit = document.elementFromPoint(x, y);
        return hit ? hit.closest(".x3d-col, .x3d-tray") : null;
      };
      const mv = (ev) => {
        if (!ghost){
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
          ghost = make("div", "x3d-ghost", byKey[key].name);
          document.body.appendChild(ghost);
          dragging = key;
          from.classList.add("x3d-lifted");
        }
        ev.preventDefault();
        ghost.style.left = ev.clientX + "px";
        ghost.style.top = ev.clientY + "px";
        const z = zoneAt(ev.clientX, ev.clientY);
        const zone = z && s.contains(z) ? z : null;
        if (zone !== over){ if (over) over.classList.remove("x3d-over"); over = zone; if (over) over.classList.add("x3d-over"); }
      };
      const up = () => {
        window.removeEventListener("pointermove", mv);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        if (!ghost) return;
        ghost.remove();
        from.classList.remove("x3d-lifted");
        from.dataset.dragged = "1";
        dragging = null;
        if (over){
          over.classList.remove("x3d-over");
          const kind = over.dataset.kind || "";
          if ((put[key] || "") !== kind) move(key, kind);
        }
        /* the click that follows a drag is swallowed above; on a finger
           there may not be one, so clear the mark shortly after */
        setTimeout(() => { delete from.dataset.dragged; }, 400);
      };
      window.addEventListener("pointermove", mv, { passive:false });
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    }

    function paintAll(){
      paintCount();
      paintSort();
      if (view) view.ticks(found);
      flat.querySelectorAll(".x3d-flat-btn").forEach(x => x.classList.toggle("found", found.indexOf(x.dataset.key) >= 0));
    }

    /* ---- the buttons over the desk ---- */
    cardClose.addEventListener("click", shut);
    resetBtn.addEventListener("click", () => { shut(); if (view) view.home(); });
    zoomIn.addEventListener("click", () => { if (view) view.zoom(0.8); });
    zoomOut.addEventListener("click", () => { if (view) view.zoom(1.25); });
    let lastHelp = -1;
    helpBtn.addEventListener("click", () => {
      const left = unfound();
      if (!left.length) return;
      lastHelp = (lastHelp + 1) % left.length;
      const k = left[lastHelp].key;
      shut();
      if (view){ view.glow(k); view.look(k); canvas.focus({ preventScroll:true }); }
      else pick(k);
      hint.textContent = "Look for the yellow arrow, and click on the device under it.";
      hint.classList.remove("x3d-gone");
    });

    function goFlat(){
      broken = true;
      loading.hidden = true;
      stage.classList.add("x3d-noview");
      hint.textContent = "The 3D desk could not start on this computer, so here are the devices as buttons instead.";
      hint.classList.remove("x3d-gone");
      [zoomIn, zoomOut, resetBtn].forEach(x => { x.hidden = true; });
      helpBtn.hidden = true;
      flat.hidden = false;
      flat.innerHTML = "";
      list.forEach((it, i) => {
        const btn = make("button", "x3d-flat-btn", "Device " + (i + 1));
        btn.type = "button";
        btn.dataset.key = it.key;
        btn.addEventListener("click", () => { pick(it.key); btn.textContent = it.name; });
        if (found.indexOf(it.key) >= 0) btn.textContent = it.name;
        flat.appendChild(btn);
      });
      paintAll();
    }

    /* Made the first time the stage has a size, so it is drawn the right
       shape; made again if the task comes back to the page after leaving. */
    function start(){
      if (view || starting || broken) return;
      if (!s.isConnected || !canvas.clientWidth || !canvas.clientHeight) return;
      starting = true;
      loadThree().then(T => {
        starting = false;
        if (!s.isConnected){ return; }
        view = makeView(T, stage, canvas, sc, list.map(x => x.key), {
          pick, touched(){ hint.classList.add("x3d-gone"); },
          lost(){ if (view){ view.dispose(); view = null; } goFlat(); }
        });
        if (!view){ goFlat(); return; }
        loading.hidden = true;
        view.ticks(found);
        if (open){ view.choose(open); }
      }).catch(() => { starting = false; goFlat(); });
    }
    const ro = window.ResizeObserver ? new ResizeObserver(() => { if (view) view.resize(); else start(); }) : null;
    if (ro) ro.observe(stage);
    else setTimeout(start, 50);
    /* give the graphics back once the task has gone from the page */
    const watch = setInterval(() => {
      if (s.isConnected) { if (!view) start(); return; }
      if (view){ view.dispose(); view = null; }
      if (!document.body.contains(s) && !s.parentNode){ clearInterval(watch); if (ro) ro.disconnect(); }
    }, 2500);

    paintAll();

    return {
      section: s,
      get: () => touched ? { found: found.slice(), put: Object.assign({}, put), used: Object.assign({}, used) } : null,
      set: (v) => {
        if (!v || typeof v !== "object") return;
        found = (Array.isArray(v.found) ? v.found : []).filter(k => byKey[k]).filter((k, i, a) => a.indexOf(k) === i);
        put = {}; used = {};
        Object.keys(v.put || {}).forEach(k => { if (found.indexOf(k) >= 0 && (v.put[k] === "input" || v.put[k] === "output")) put[k] = v.put[k]; });
        Object.keys(v.used || {}).forEach(k => { if (byKey[k]) used[k] = String(v.used[k] || "").slice(0, USED_MAX); });
        touched = true;
        if (found.length) hint.classList.add("x3d-gone");
        if (sort) COLS.forEach(([kind]) => { cols[kind].rows.innerHTML = ""; });
        paintAll();
        if (broken) goFlat();
      },
      done: () => found.length >= list.length && (!sort || list.every(x => put[x.key]))
    };
  };

  /* For the builder, the PDF and cover lessons: the items a lesson shows,
     and whether a saved answer counts as having done it. */
  window.explore3d = {
    SCENES,
    items: itemsOf,
    done(b, v){
      const list = itemsOf(b);
      const found = v && Array.isArray(v.found) ? v.found : [];
      const put = (v && v.put) || {};
      return list.every(x => found.indexOf(x.key) >= 0) && (b.sort === false || list.every(x => put[x.key]));
    }
  };
})();
