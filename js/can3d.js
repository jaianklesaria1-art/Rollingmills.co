/* 3D can (reused from the live rmtaproom drawer-can.js: lathe profile, ring pull, printed wrap, condensation).
   Changes for this demo: any number of canvases, labels can be generated (beer name on a colour wrap) when a beer
   has no label art yet, no ABV printed when it is unknown, and the can only renders while it is on screen. */
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loadImg = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const fontsReady = document.fonts ? Promise.all([document.fonts.load("80px Anton"), document.fonts.load('30px "JetBrains Mono"'), document.fonts.load('80px "Sedgwick Ave Display"')]).catch(() => {}) : Promise.resolve();
  const hexToRgb = hx => { const n = parseInt(hx.slice(1), 16); return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; };

  function create(canvas, opts = {}) {
    if (!window.THREE) return null;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
    const R = 1, H = 3.2, h = H / 2;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
    camera.position.set(0, 0.2, opts.dist || 13); camera.lookAt(0, 0, 0);

    const pm = new THREE.PMREMGenerator(renderer); let envTex = null;
    function makeEnv(col) {
      const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
      g.fillStyle = "#0a0a0a"; g.fillRect(0, 0, 1024, 512);
      const box = (x, w, a, rgb) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(.5, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x, 70, w, 360); };
      box(150, 120, 1, "255,255,255"); box(610, 70, .7, "255,255,255"); box(820, 170, .75, col);
      g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(0, 0, 1024, 24);
      const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
      if (envTex) envTex.dispose(); envTex = pm.fromEquirectangular(t).texture; scene.environment = envTex; t.dispose();
    }
    makeEnv("255,178,223");
    scene.add(new THREE.AmbientLight(0xffffff, .35));
    const key = new THREE.SpotLight(0xfff4e0, 2, 40, .5, .6, 1); key.position.set(-3, 8, 7); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(-6, 2, -4); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0xffffff, .9); rim2.position.set(6, 3, -4); scene.add(rim2);

    const metal = new THREE.MeshPhysicalMaterial({ color: 0xd2d4d6, metalness: 1, roughness: .32, clearcoat: .3, clearcoatRoughness: .3, side: THREE.DoubleSide });
    const labelMat = new THREE.MeshPhysicalMaterial({ metalness: .5, roughness: .36, clearcoat: 1, clearcoatRoughness: .07 });
    const V = (x, y) => new THREE.Vector2(x, y);
    const can = new THREE.Group();
    [new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 160, 1, true, -Math.PI, Math.PI * 2), labelMat),
     new THREE.Mesh(new THREE.LatheGeometry([V(R, h), V(.995, h + .06), V(.95, h + .17), V(.885, h + .27), V(.855, h + .31), V(.858, h + .335),
       V(.85, h + .352), V(.834, h + .355), V(.822, h + .345), V(.812, h + .3), V(.79, h + .272), V(.775, h + .268), V(.6, h + .272), V(.001, h + .275)], 128), metal),
     new THREE.Mesh(new THREE.LatheGeometry([V(.001, -h - .02), V(.45, -h - .06), V(.62, -h - .12), V(.68, -h - .145), V(.72, -h - .148),
       V(.8, -h - .12), V(.92, -h - .06), V(.98, -h - .02), V(R, -h)], 128), metal)
    ].forEach(m => can.add(m));
    const tabShape = new THREE.Shape();
    tabShape.absarc(0, .1, .13, 0, Math.PI, false); tabShape.lineTo(-.13, -.14); tabShape.absarc(0, -.14, .13, Math.PI, Math.PI * 2, false); tabShape.lineTo(.13, .1);
    const hole = new THREE.Path(); hole.absellipse(0, .09, .075, .06, 0, Math.PI * 2, true); tabShape.holes.push(hole);
    const tab = new THREE.Mesh(new THREE.ExtrudeGeometry(tabShape, { depth: .012, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 24 }), metal);
    tab.rotation.x = -Math.PI / 2; tab.position.set(0, h + .285, .2); can.add(tab);
    const rig = new THREE.Group(); rig.add(can); scene.add(rig);

    // fizz burst for open(): small white points shooting out of the top
    const NF = 160, fpos = new Float32Array(NF * 3), fvel = [];
    const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute("position", new THREE.BufferAttribute(fpos, 3));
    const fmat = new THREE.PointsMaterial({ color: 0xffffff, size: .07, transparent: true, opacity: 0, depthWrite: false });
    const fizz = new THREE.Points(fgeo, fmat); can.add(fizz);
    let fizzT = null, tabT = null;
    function burst() {
      for (let i = 0; i < NF; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.random() * .25;
        fpos[i * 3] = Math.cos(a) * r; fpos[i * 3 + 1] = h + .3; fpos[i * 3 + 2] = .15 + Math.sin(a) * r;
        fvel[i] = [(Math.random() - .5) * .05, .06 + Math.random() * .09, (Math.random() - .3) * .05];
      }
      fgeo.attributes.position.needsUpdate = true; fizzT = performance.now(); tabT = performance.now();
    }
    function stepFizz(now) {
      if (tabT) { const p = Math.min((now - tabT) / 450, 1); tab.rotation.x = -Math.PI / 2 + Math.sin(p * Math.PI) * 1.1 * (p < .5 ? 1 : .9); tab.position.y = h + .285 + Math.sin(p * Math.PI) * .05; if (p === 1) { tab.rotation.x = -Math.PI / 2 + .55; tabT = null; } }
      if (!fizzT) return;
      const p = (now - fizzT) / 1300;
      if (p >= 1) { fmat.opacity = 0; fizzT = null; return; }
      fmat.opacity = 1 - p;
      for (let i = 0; i < NF; i++) { fpos[i * 3] += fvel[i][0]; fpos[i * 3 + 1] += fvel[i][1]; fpos[i * 3 + 2] += fvel[i][2]; fvel[i][1] -= .004; }
      fgeo.attributes.position.needsUpdate = true;
    }

    const texCache = {};
    async function labelTexture(b) {
      if (texCache[b.slug]) return texCache[b.slug];
      const [img] = await Promise.all([loadImg(b.img), fontsReady]);
      const W = 2048, TH = Math.round(W * H / (2 * Math.PI * R));
      const c = document.createElement("canvas"); c.width = W; c.height = TH; const g = c.getContext("2d");
      let edge = b.bg || "#151515";
      if (img) {
        const q = document.createElement("canvas"); q.width = q.height = 24; const qc = q.getContext("2d"); qc.drawImage(img, 0, 0, 24, 24);
        const d = qc.getImageData(0, 0, 24, 24).data; let r = 0, gg = 0, bb = 0, n = 0;
        for (let i = 0; i < 24; i++) for (const [x, y] of [[i, 0], [i, 23], [0, i], [23, i]]) { const o = (y * 24 + x) * 4; r += d[o]; gg += d[o + 1]; bb += d[o + 2]; n++; }
        edge = `rgb(${r / n | 0},${gg / n | 0},${bb / n | 0})`;
      }
      g.fillStyle = edge; g.fillRect(0, 0, W, TH);
      const s = TH * .94;
      if (img) {
        g.save(); g.globalAlpha = .18; g.drawImage(img, W / 2 - s * 1.55, (TH - s) / 2, s, s); g.drawImage(img, W / 2 + s * .55, (TH - s) / 2, s, s); g.restore();
        g.drawImage(img, W / 2 - s / 2, (TH - s) / 2, s, s);
      } else {
        // generated front: beer name big, stacked, in the beer's colours (no label art from the client yet)
        g.save(); g.translate(W / 2, TH / 2); g.rotate(-.06);
        const words = b.name.toUpperCase().split(" ");
        let fs = TH * (words.length > 2 ? .2 : .27); g.font = `${fs}px Anton`;
        while (words.some(w => g.measureText(w).width > s * .66)) { fs -= 6; g.font = `${fs}px Anton`; }
        g.textAlign = "center"; g.textBaseline = "middle";
        const lh = fs * .98, y0 = -((words.length - 1) * lh) / 2;
        words.forEach((w, i) => { g.fillStyle = "rgba(0,0,0,.35)"; g.fillText(w, 10, y0 + i * lh + 10); g.fillStyle = b.fg || "#fff"; g.fillText(w, 0, y0 + i * lh); });
        g.restore();
        g.fillStyle = b.fg || "#fff"; g.globalAlpha = .9; g.font = `${TH * .045}px "JetBrains Mono"`; g.textAlign = "center";
        g.fillText(b.style.toUpperCase(), W / 2, TH * .9); g.globalAlpha = 1;
      }
      g.fillStyle = "rgba(10,10,10,.82)"; g.fillRect(0, 0, W * .3, TH); g.fillRect(W * .76, 0, W * .24, TH);
      g.fillStyle = b.hl; g.fillRect(0, TH * .03, W, 5); g.fillRect(0, TH * .97 - 5, W, 5);
      g.save(); g.translate(W * .14, TH / 2); g.rotate(-Math.PI / 2);
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f1ede4";
      let fs2 = TH * .16; g.font = `${fs2}px Anton`; while (g.measureText("ROLLING MILLS").width > TH * .82) { fs2 -= 4; g.font = `${fs2}px Anton`; }
      g.fillText("ROLLING MILLS", 0, 0);
      g.fillStyle = b.hl; g.font = `${TH * .03}px "JetBrains Mono"`; g.fillText("BREWED IN KANDIVALI · MUMBAI", 0, TH * .11);
      g.restore();
      const px = W * .79; g.textAlign = "left"; g.fillStyle = b.hl; g.font = `${TH * .032}px "JetBrains Mono"`;
      g.fillText(b.style.toUpperCase().slice(0, 26), px, TH * .22);
      g.fillStyle = "#f1ede4"; let fs3 = TH * .1; g.font = `${fs3}px Anton`; let y = TH * .34;
      b.name.toUpperCase().split(" ").forEach(w => { g.fillText(w, px, y); y += TH * .1; });
      if (b.abv) { g.fillStyle = b.hl; g.font = `${TH * .06}px Anton`; g.fillText(`${b.abv}% ABV`, px, y + TH * .03); }
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      g.save(); g.globalAlpha = .05; g.fillStyle = "#fff"; for (let i = 0; i < 2600; i++) g.fillRect(rnd() * W, rnd() * TH, 1.6, 1.6); g.restore();
      for (let i = 0; i < 170; i++) {
        const x = rnd() * W, yy = rnd() * TH, r = 1.4 + rnd() * rnd() * 6;
        g.fillStyle = "rgba(0,0,0,.16)"; g.beginPath(); g.arc(x, yy + r * .25, r, 0, Math.PI * 2); g.fill();
        const gr = g.createRadialGradient(x - r * .35, yy - r * .35, 0, x, yy, r); gr.addColorStop(0, "rgba(255,255,255,.75)"); gr.addColorStop(.35, "rgba(255,255,255,.14)"); gr.addColorStop(1, "rgba(255,255,255,.02)");
        g.fillStyle = gr; g.beginPath(); g.arc(x, yy, r, 0, Math.PI * 2); g.fill();
      }
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return (texCache[b.slug] = t);
    }

    function resize() {
      const w = canvas.clientWidth, hh = canvas.clientHeight; if (!w || !hh) return;
      renderer.setSize(w, hh, false); camera.aspect = w / hh;
      const d = opts.dist || 13;
      camera.position.z = camera.aspect < .75 ? d / Math.max(camera.aspect / .75, .6) : d;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(canvas);

    let drag = 0, dragging = false, lastX = 0, mx = 0, my = 0;
    canvas.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => { if (dragging) { drag += (e.clientX - lastX) * .012; lastX = e.clientX; } });
    ["pointerup", "pointercancel"].forEach(t => canvas.addEventListener(t, () => { dragging = false; }));
    if (opts.followMouse && matchMedia("(pointer:fine)").matches) addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

    const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    let intro = null, t0 = performance.now(), base = 0, visible = false, running = false, scrollSpin = 0, lastY = scrollY;
    addEventListener("scroll", () => { scrollSpin += (scrollY - lastY) * .004; lastY = scrollY; }, { passive: true });
    function frame(now) {
      if (!visible) { running = false; return; }
      const t = (now - t0) / 1000;
      if (intro) {
        const p = Math.min((now - intro) / 1400, 1);
        can.position.y = 2.6 * (1 - ease(p)); can.rotation.y = (1 - ease(p)) * -Math.PI * 2;
        if (p === 1) intro = null;
      } else if (!reduce) can.position.y = Math.sin(t * .9) * .08;
      if (!dragging) { drag *= .985; if (!reduce) base += .005; }
      stepFizz(now); scrollSpin *= .92;
      rig.rotation.set(.05 + my * .25, base + drag + scrollSpin + mx * .6, -.12 + mx * .08);
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    function start() { if (!running && visible) { running = true; requestAnimationFrame(frame); } }
    new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); }).observe(canvas);

    let current = null;
    return {
      async show(b) {
        current = b.slug; resize();
        const tex = await labelTexture(b); if (current !== b.slug) return;
        labelMat.map = tex; labelMat.needsUpdate = true;
        rim.color.set(b.hl); makeEnv(hexToRgb(b.hl));
        drag = 0; base = 0; can.rotation.y = 0; intro = reduce ? null : performance.now();
        start();
      },
      open() { tab.rotation.x = -Math.PI / 2; burst(); start(); }
    };
  }
  window.RMCan = { create };
})();
