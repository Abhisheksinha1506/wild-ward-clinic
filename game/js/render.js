/* render.js — canvas renderer for "Wild Ward Clinic".
   The title is a zoo gate at sunrise. The vet picker shows the three vets
   in scrubs. The zoo is a map of themed enclosures (ice, savannah, bamboo,
   jungle, sea, reptile house), each with its animals drawn as side-view
   sprites and status badges. Cases take place in an exam room: the animal
   lies on the table with the body-part hotspots, a clipboard holds the
   findings, diagnoses or treatment task, and a tool tray holds sixteen
   drawn tools. Feeding shows the enclosure, the food choices and the throw
   meter. Reads the state and draws it; it never changes the rules.

   Collects clickable regions each frame for game.js hit-testing, in CSS
   pixels; every region is drawn where its button or hotspot appears. */
(function (root) {
  "use strict";
  const D = root.GF_DATA;
  const C = D.colors;
  const FONT = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
  const INK = "#14110c";
  const MAX_RATIO = 2;
  const VET_LOOK = { hana: { hair: "#2a1a14", scrub: "#4aa3a0", skin: "#f1c9a5" }, leo: { hair: "#6a3a1a", scrub: "#5a7fd0", skin: "#c98e62" }, june: { hair: "#d8b060", scrub: "#c86a9a", skin: "#f3d7bf" } };
  const HAB_LOOK = {
    asia: { sky: "#cfe8c0", ground: "#7fb06a", deco: "bamboo" }, pacific: { sky: "#bfe0f4", ground: "#4a90c0", deco: "water" },
    africa1: { sky: "#f6dca0", ground: "#d2b06a", deco: "acacia" }, africa2: { sky: "#f4d0a0", ground: "#c8a060", deco: "acacia" },
    arctic1: { sky: "#e4f2fb", ground: "#cfe4f2", deco: "ice" }, arctic2: { sky: "#e8f4fc", ground: "#d8ecf8", deco: "ice" },
    reptile: { sky: "#cfe6b8", ground: "#6a8a4a", deco: "glass" }, indomalaya: { sky: "#bfe0a8", ground: "#4f8a40", deco: "jungle" }
  };
  const STATUS = { sick: ["SICK", "#ff6a55"], hungry: ["HUNGRY", "#e8c96a"], treated: ["TREATED", "#7ee08a"], dead: ["LOST", "#8a8a8a"], idle: ["HEALTHY", "#9ab08a"] };
  /* body part hotspot layout (fractions of the animal box) — same as before, so clicks pick the same part */
  const PART_POS = {
    head: [0.62, 0.18], eyes: [0.66, 0.14], ears: [0.58, 0.05], nose: [0.85, 0.22],
    mouth: [0.8, 0.32], jaw_upper: [0.78, 0.26], jaw_lower: [0.78, 0.36],
    teeth: [0.82, 0.3], broken_tooth: [0.84, 0.32], overgrown_teeth: [0.8, 0.28],
    abscessed_tooth: [0.86, 0.3], gums: [0.8, 0.34], neck: [0.6, 0.42],
    chest: [0.55, 0.5], back: [0.4, 0.35], abdomen: [0.45, 0.6],
    wound: [0.35, 0.55], tail: [0.08, 0.5], trunk: [0.9, 0.5],
    beak: [0.85, 0.16], wing_l: [0.45, 0.3], wing_r: [0.45, 0.65],
    carapace: [0.5, 0.4], claws: [0.7, 0.85],
    leg_l_front: [0.62, 0.85], leg_r_front: [0.55, 0.85],
    leg_l_back: [0.35, 0.85], leg_r_back: [0.28, 0.85],
    paw_l_front: [0.6, 0.88], paw_r_front: [0.52, 0.88],
    hoof_l_front: [0.62, 0.9], hoof_r_front: [0.54, 0.9],
    hand_l: [0.6, 0.8], hand_r: [0.5, 0.8]
  };
  const calmQuery = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const look = { last: 0 };
  let ctx = null;

  function init(canvas) {
    const c = canvas.getContext("2d");
    function fit() {
      const dpr = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();
    window.addEventListener("resize", fit);
    return { ctx: c, fit, w: () => canvas.clientWidth, h: () => canvas.clientHeight, regions: [] };
  }

  const fill = (c, lw) => FX.ink(ctx, c, lw == null ? 2 : lw, INK);
  const pulse = t => FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
  const txt = (s, x, y, o) => FX.text(ctx, s, x, y, Object.assign({ font: FONT, weight: 700, size: 14, color: C.ink }, o));
  function region(view, type, id, x, y, w, h) { view.regions.push({ type, id, x, y, w, h }); }
  function button(view, type, id, x, y, w, h, label, o) {
    o = o || {};
    const sel = o.selected, off = o.disabled;
    FX.shadow(ctx, x + w / 2, y + h + 2, w * 0.45, 4, 0.25);
    FX.box(ctx, x, y + 3, w, h, 10); ctx.fillStyle = sel ? "#a8862e" : off ? "#1a2416" : "#1c2a18"; ctx.fill();
    FX.box(ctx, x, y, w, h, 10); fill(sel ? FX.fade(ctx, 0, y, 0, y + h, ["#ffe39a", "#e8c96a"]) : off ? "#25331f" : FX.fade(ctx, 0, y, 0, y + h, ["#3c5a32", "#2a3d24"]), sel ? 2.5 : 2);
    txt(label, x + w / 2, y + h / 2 + (o.size || 14) * 0.36, { size: o.size || 14, weight: o.bold === false ? 700 : 900, color: off ? "#5a6a50" : sel ? "#2a1e08" : C.ink, fit: w - 12 });
    if (!off) region(view, type, id, x, y, w, h);
  }

  // ---------- animals ----------
  function animal(sp, x, y, s, t, mood) {
    if (!sp) return;
    const col = sp.color, id = sp.id, sh = sp.shape;
    const breathe = FX.view.calm || mood === "dead" ? 0 : Math.sin(t * 2.4 + x) * s * 0.02;
    ctx.save(); ctx.translate(x, y);
    if (mood === "dead") ctx.globalAlpha = 0.45;
    FX.disc(ctx, 0, s * 0.62, s * 0.9, s * 0.13); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fill();
    const eye = (ex, ey, r) => { if (mood === "dead") { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ex - r, ey - r); ctx.lineTo(ex + r, ey + r); ctx.moveTo(ex + r, ey - r); ctx.lineTo(ex - r, ey + r); ctx.stroke(); return; } FX.disc(ctx, ex, ey, r); ctx.fillStyle = INK; ctx.fill(); FX.disc(ctx, ex + r * 0.3, ey - r * 0.3, r * 0.35); ctx.fillStyle = "#fff"; ctx.fill(); };
    if (sh === "bird") {
      if (id === "penguin") {
        FX.disc(ctx, 0, s * 0.05, s * 0.42, s * 0.6 + breathe); fill(col, 2);
        FX.disc(ctx, s * 0.08, s * 0.12, s * 0.28, s * 0.46); fill("#f4f4f0", 1.5);
        FX.disc(ctx, s * 0.05, -s * 0.5, s * 0.3); fill(col, 2);
        FX.poly(ctx, [s * 0.3, -s * 0.5, s * 0.55, -s * 0.44, s * 0.3, -s * 0.4]); fill("#f0a030", 1.5);
        FX.disc(ctx, -s * 0.36, 0, s * 0.12, s * 0.36); fill(col, 1.5);
        for (const fx of [-0.12, 0.18]) { FX.disc(ctx, fx * s, s * 0.6, s * 0.14, s * 0.06); fill("#f0a030", 1.2); }
        eye(s * 0.16, -s * 0.54, s * 0.05);
      } else {
        FX.poly(ctx, [-s * 0.2, -s * 0.15, -s * 0.95, -s * 0.5 + breathe * 4, -s * 0.75, s * 0.05]); fill("#4a3a2a", 2);
        FX.disc(ctx, -s * 0.05, s * 0.05, s * 0.55, s * 0.36); fill(col, 2);
        FX.poly(ctx, [-s * 0.55, 0, -s * 0.95, s * 0.2, -s * 0.5, s * 0.25]); fill(col, 1.5);
        FX.disc(ctx, s * 0.5, -s * 0.3, s * 0.26); fill("#f4f0e8", 2);
        FX.poly(ctx, [s * 0.7, -s * 0.36, s * 0.95, -s * 0.24, s * 0.72, -s * 0.16]); fill("#f0b030", 1.5);
        eye(s * 0.6, -s * 0.36, s * 0.05);
        ctx.strokeStyle = "#f0b030"; ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(0, s * 0.38); ctx.lineTo(0, s * 0.6); ctx.moveTo(s * 0.15, s * 0.38); ctx.lineTo(s * 0.15, s * 0.6); ctx.stroke();
      }
    } else if (sh === "tortoise") {
      FX.disc(ctx, s * 0.78, -s * 0.05, s * 0.22, s * 0.18); fill("#8a9a62", 2);
      for (const lx of [-0.5, 0.45]) { FX.box(ctx, lx * s - s * 0.1, s * 0.25, s * 0.2, s * 0.32, s * 0.08); fill("#8a9a62", 1.5); }
      FX.disc(ctx, 0, s * 0.1, s * 0.8, s * 0.5 + breathe); ctx.save(); ctx.clip(); ctx.fillStyle = FX.fade(ctx, 0, -s * 0.4, 0, s * 0.5, ["#a8b070", col, "#4a5a32"]); ctx.fillRect(-s, -s, s * 2, s * 1.3); ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; FX.disc(ctx, 0, s * 0.1, s * 0.8, s * 0.5 + breathe); ctx.stroke();
      ctx.strokeStyle = "rgba(40,50,20,.6)"; ctx.lineWidth = 1.6; for (const [hx, hy] of [[-0.35, -0.05], [0.05, -0.15], [0.42, -0.02], [-0.15, 0.25], [0.25, 0.25]]) { FX.poly(ctx, [hx * s - s * 0.13, hy * s, hx * s, hy * s - s * 0.1, hx * s + s * 0.13, hy * s, hx * s + s * 0.08, hy * s + s * 0.12, hx * s - s * 0.08, hy * s + s * 0.12]); ctx.stroke(); }
      FX.box(ctx, -s * 0.82, s * 0.28, s * 1.64, s * 0.1, s * 0.05); fill("#c8b878", 1.5);
      eye(s * 0.86, -s * 0.1, s * 0.045);
    } else if (sh === "croc" || sh === "lizard") {
      const croc = sh === "croc";
      FX.poly(ctx, [-s * 0.4, 0, -s * 1.05, s * 0.15, -s * 0.4, s * 0.3]); fill(col, 2);
      for (const lx of [-0.4, -0.1, 0.25, 0.5]) { FX.box(ctx, lx * s, s * 0.22, s * 0.14, s * 0.3, s * 0.06); fill(col, 1.5); }
      FX.disc(ctx, 0, s * 0.1, s * 0.6, s * 0.26 + breathe); fill(FX.fade(ctx, 0, -s * 0.2, 0, s * 0.4, [croc ? "#7a9a50" : "#8a9a62", col]), 2);
      if (croc) for (let i = 0; i < 6; i++) { FX.poly(ctx, [-s * 0.5 + i * s * 0.18, -s * 0.12, -s * 0.44 + i * s * 0.18, -s * 0.24, -s * 0.38 + i * s * 0.18, -s * 0.12]); fill("#4a6a2a", 1); }
      FX.poly(ctx, [s * 0.45, -s * 0.12, croc ? s * 1.05 : s * 0.85, -s * 0.02, croc ? s * 1.05 : s * 0.85, s * 0.1, s * 0.45, s * 0.25]); fill(col, 2);
      if (croc) { ctx.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { FX.poly(ctx, [s * 0.6 + i * s * 0.09, s * 0.04, s * 0.64 + i * s * 0.09, s * 0.12, s * 0.68 + i * s * 0.09, s * 0.04]); ctx.fill(); } }
      else { ctx.strokeStyle = "#e05050"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s * 0.85, s * 0.05); ctx.lineTo(s * 1.0, s * 0.02); ctx.stroke(); }
      eye(s * 0.6, -s * 0.1, s * 0.05);
    } else if (sh === "primate") {
      const big = id === "orangutan";
      ctx.strokeStyle = INK; ctx.lineWidth = s * 0.2; ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.1); ctx.quadraticCurveTo(-s * 0.55, s * 0.2, -s * 0.45, s * 0.58); ctx.moveTo(s * 0.25, -s * 0.1); ctx.quadraticCurveTo(s * 0.6, s * 0.2, s * 0.5, s * 0.58); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = s * 0.15; ctx.stroke();
      if (!big) { ctx.strokeStyle = col; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.3); ctx.quadraticCurveTo(-s * 0.9, s * 0.2, -s * 0.8, -s * 0.3); ctx.stroke(); }
      FX.disc(ctx, 0, s * 0.15, s * (big ? 0.42 : 0.32), s * 0.42 + breathe); fill(col, 2);
      FX.disc(ctx, 0, s * 0.22, s * 0.2, s * 0.26); fill(big ? "#c89a6a" : "#d8b890", 1.5);
      FX.disc(ctx, s * 0.05, -s * 0.38, s * (big ? 0.34 : 0.28)); fill(col, 2);
      if (big) { FX.disc(ctx, -s * 0.28, -s * 0.36, s * 0.14, s * 0.2); fill("#b88a5a", 1.5); FX.disc(ctx, s * 0.38, -s * 0.36, s * 0.14, s * 0.2); fill("#b88a5a", 1.5); }
      else { FX.disc(ctx, -s * 0.24, -s * 0.42, s * 0.1); fill("#d8b890", 1.5); FX.disc(ctx, s * 0.34, -s * 0.42, s * 0.1); fill("#d8b890", 1.5); }
      FX.disc(ctx, s * 0.1, -s * 0.32, s * 0.2, s * 0.17); fill(big ? "#c89a6a" : "#e8c8a0", 1.5);
      eye(s * 0.02, -s * 0.44, s * 0.04); eye(s * 0.18, -s * 0.44, s * 0.04);
    } else if (sh === "otter") {
      FX.poly(ctx, [-s * 0.5, s * 0.1, -s * 1.0, s * 0.3, -s * 0.55, s * 0.32]); fill(col, 2);
      FX.disc(ctx, -s * 0.05, s * 0.15, s * 0.6, s * 0.3 + breathe); fill(col, 2);
      FX.disc(ctx, s * 0.55, -s * 0.12, s * 0.28, s * 0.24); fill("#c8b8a0", 2);
      FX.disc(ctx, s * 0.4, -s * 0.32, s * 0.06); fill(col, 1.2);
      for (const lx of [-0.35, 0.25]) { FX.disc(ctx, lx * s, s * 0.45, s * 0.1, s * 0.07); fill("#5a4a3a", 1.2); }
      ctx.fillStyle = INK; FX.disc(ctx, s * 0.8, -s * 0.1, s * 0.05); ctx.fill();
      ctx.strokeStyle = "rgba(30,20,10,.6)"; ctx.lineWidth = 1; for (const dy of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.72, -s * 0.06); ctx.lineTo(s * 0.95, -s * 0.06 + dy * s * 0.06); ctx.stroke(); }
      eye(s * 0.6, -s * 0.18, s * 0.045);
    } else {   // quadruped
      const ele = id === "elephant", zebra = id === "zebra", cat = id === "lion" || id === "tiger", panda = id === "panda", bear = id === "bear" || id === "polarbear";
      const leg = panda ? "#1e1e1e" : col, bodyH = ele ? 0.42 : 0.34;
      for (const lx of [-0.5, -0.32, 0.28, 0.46]) { FX.box(ctx, lx * s - s * 0.08, s * 0.15, s * (ele ? 0.2 : 0.15), s * 0.45, s * 0.06); fill(leg, 1.8); }
      ctx.strokeStyle = col; ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(-s * 0.65, -s * 0.02); ctx.quadraticCurveTo(-s * 0.9, s * 0.1, -s * 0.85, s * 0.35); ctx.stroke();
      if (cat) { FX.disc(ctx, -s * 0.86, s * 0.38, s * 0.06); ctx.fillStyle = id === "lion" ? "#7a4a1a" : INK; ctx.fill(); }
      FX.disc(ctx, -s * 0.05, 0, s * (ele ? 0.72 : 0.66), s * bodyH + breathe); fill(FX.fade(ctx, 0, -s * 0.3, 0, s * 0.3, [col, col, shade(col)]), 2);
      if (panda) { FX.disc(ctx, s * 0.3, -s * 0.02, s * 0.25, s * 0.32); ctx.fillStyle = "#1e1e1e"; ctx.fill(); }
      if (zebra || id === "tiger") { ctx.save(); FX.disc(ctx, -s * 0.05, 0, s * 0.66, s * bodyH); ctx.clip(); ctx.strokeStyle = zebra ? "#2a2a34" : "#2a1a10"; ctx.lineWidth = s * 0.06; for (let i = -4; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.16, -s * 0.4); ctx.quadraticCurveTo(i * s * 0.16 + s * 0.08, 0, i * s * 0.16 - s * 0.02, s * 0.2); ctx.stroke(); } ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 2; FX.disc(ctx, -s * 0.05, 0, s * 0.66, s * bodyH); ctx.stroke(); }
      const hx = ele ? s * 0.62 : s * 0.62, hy = ele ? -s * 0.2 : -s * 0.26;
      if (id === "lion") { FX.disc(ctx, hx - s * 0.04, hy, s * 0.36); fill("#9a5a20", 2); }
      if (ele) { FX.disc(ctx, hx - s * 0.12, hy + s * 0.02, s * 0.26, s * 0.32); fill(shade(col), 2); }
      if (zebra) { FX.poly(ctx, [hx - s * 0.32, hy - s * 0.05, hx - s * 0.1, hy - s * 0.22, hx + s * 0.05, hy - s * 0.1, hx - s * 0.25, hy + s * 0.2]); fill("#2a2a34", 1.5); }
      if (!ele) for (const ex of [-0.14, 0.12]) { FX.disc(ctx, hx + ex * s, hy - s * 0.2, s * 0.08); fill(panda ? "#1e1e1e" : col, 1.5); }
      FX.disc(ctx, hx, hy, s * (ele ? 0.28 : 0.24), s * (ele ? 0.28 : 0.22)); fill(col, 2);
      if (ele) { ctx.strokeStyle = INK; ctx.lineWidth = s * 0.15; ctx.beginPath(); ctx.moveTo(hx + s * 0.16, hy + s * 0.08); ctx.quadraticCurveTo(hx + s * 0.42, hy + s * 0.4, hx + s * 0.3, hy + s * 0.68); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = s * 0.11; ctx.stroke(); FX.poly(ctx, [hx + s * 0.12, hy + s * 0.12, hx + s * 0.3, hy + s * 0.2, hx + s * 0.14, hy + s * 0.2]); fill("#f4f0e0", 1.2); }
      else { FX.disc(ctx, hx + s * 0.18, hy + s * 0.06, s * 0.13, s * 0.1); fill(bear || panda ? shade(col, 0.85) : id === "lion" ? "#e8c890" : zebra ? "#3a3a44" : "#f4e8d0", 1.5); FX.disc(ctx, hx + s * 0.28, hy + s * 0.03, s * 0.04); ctx.fillStyle = INK; ctx.fill(); }
      if (panda) { FX.disc(ctx, hx + s * 0.06, hy - s * 0.02, s * 0.08, s * 0.06); ctx.fillStyle = "#1e1e1e"; ctx.fill(); }
      eye(hx + s * 0.06, hy - s * 0.04, s * 0.04);
    }
    ctx.restore();
  }
  function shade(hex, k) {
    k = k == null ? 0.7 : k;
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
    return `rgb(${r},${g},${b})`;
  }
  function vet(id, x, y, s) {
    const v = VET_LOOK[id] || VET_LOOK.hana;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    FX.disc(ctx, 0, 62, 34, 6); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fill();
    FX.poly(ctx, [-26, 60, -22, 4, 22, 4, 26, 60]); fill(v.scrub, 2);
    FX.poly(ctx, [-8, 4, 0, 16, 8, 4]); fill("#f4f0e0", 1.5);
    ctx.strokeStyle = "#e0e4ec"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-10, 6); ctx.quadraticCurveTo(-14, 28, 0, 30); ctx.quadraticCurveTo(14, 28, 10, 6); ctx.stroke();
    FX.disc(ctx, 0, 32, 4); fill("#c0c8d4", 1.2);
    FX.disc(ctx, 0, -16, 18, 20); fill(v.skin, 2);
    if (id === "june") { FX.poly(ctx, [-20, -20, -22, 8, -14, 2, 14, 2, 22, 8, 20, -20, 0, -40]); fill(v.hair, 2); FX.disc(ctx, 0, -14, 15, 15); fill(v.skin, 1.5); FX.poly(ctx, [-16, -22, 0, -36, 16, -22, 4, -26]); fill(v.hair, 1.5); }
    else if (id === "leo") { FX.poly(ctx, [-18, -18, -14, -36, 6, -40, 18, -30, 18, -18, 4, -28]); fill(v.hair, 2); }
    else { FX.poly(ctx, [-19, -10, -18, -32, 0, -40, 18, -32, 19, -10, 10, -28, -10, -28]); fill(v.hair, 2); FX.disc(ctx, 0, -40, 8); fill(v.hair, 1.5); }
    ctx.fillStyle = INK; FX.disc(ctx, -6, -14, 2); ctx.fill(); FX.disc(ctx, 6, -14, 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -8, 5, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  }

  // ---------- backdrops ----------
  function sunnySky(W, H) {
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, H, ["#7ec4e8", "#cfe9f2", "#f6e6c0"]); ctx.fillRect(0, 0, W, H);
    FX.glow(ctx, W * 0.82, H * 0.18, 140, "#fff3c0", 0.7);
    for (let i = 0; i < 5; i++) { const cx = (FX.rnd(i) * W + (FX.view.calm ? 0 : FX.view.t * (6 + i * 2))) % (W + 200) - 100, cy = H * (0.1 + FX.rnd(i * 3) * 0.2); ctx.fillStyle = "rgba(255,255,255,.85)"; for (const [dx, dy, r] of [[0, 0, 26], [24, 6, 20], [-24, 6, 18], [10, -10, 18]]) { FX.disc(ctx, cx + dx, cy + dy, r); ctx.fill(); } }
  }
  function trees(W, y, n, col) { for (let i = 0; i < n; i++) { const x = (i + 0.5) * W / n + (FX.rnd(i) - 0.5) * 40, r = 34 + FX.rnd(i * 3) * 24; ctx.fillStyle = "#5a3a22"; ctx.fillRect(x - 5, y - r * 0.4, 10, r); FX.disc(ctx, x, y - r * 0.8, r); ctx.fillStyle = col; ctx.fill(); FX.disc(ctx, x - r * 0.3, y - r, r * 0.55); ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fill(); } }
  function clinicRoom(W, H) {
    ctx.fillStyle = FX.fade(ctx, 0, 0, 0, H, ["#dfeee8", "#cfe2da"]); ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(90,130,120,.18)"; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H * 0.62); ctx.stroke(); }
    for (let y = 0; y < H * 0.62; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.fillStyle = "#8fb8ac"; ctx.fillRect(0, H * 0.62, W, 6);
    ctx.fillStyle = FX.fade(ctx, 0, H * 0.62, 0, H, ["#b8c8c0", "#94a8a0"]); ctx.fillRect(0, H * 0.62 + 6, W, H);
  }

  /* ---------- SCREENS ---------- */
  function drawTitle(view, W, H, t) {
    sunnySky(W, H);
    trees(W, H * 0.7, 9, "#4f8a40");
    ctx.fillStyle = FX.fade(ctx, 0, H * 0.68, 0, H, ["#8cc070", "#5f9a4a"]); ctx.fillRect(0, H * 0.68, W, H);
    ctx.fillStyle = "#d8c8a0"; ctx.beginPath(); ctx.moveTo(W * 0.42, H); ctx.lineTo(W * 0.47, H * 0.68); ctx.lineTo(W * 0.53, H * 0.68); ctx.lineTo(W * 0.58, H); ctx.fill();
    // gate
    const gx = W / 2, gy = H * 0.68, gw = Math.min(520, W * 0.8);
    for (const sx of [-1, 1]) { FX.box(ctx, gx + sx * gw / 2 - 22, gy - 190, 44, 190, 4); fill("#8a6a4a", 2.5); FX.box(ctx, gx + sx * gw / 2 - 28, gy - 200, 56, 16, 4); fill("#6a4a2a", 2); }
    ctx.strokeStyle = INK; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(gx - gw / 2, gy - 170); ctx.quadraticCurveTo(gx, gy - 215, gx + gw / 2, gy - 170); ctx.stroke();
    ctx.strokeStyle = "#5f8a3a"; ctx.lineWidth = 14; ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 11, lx = gx - gw / 2 + a * gw, ly = gy - 170 - Math.sin(a * Math.PI) * 22; FX.disc(ctx, lx, ly - 4, 8); ctx.fillStyle = i % 2 ? "#7cc060" : "#e86a8a"; ctx.fill(); }
    ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 3; for (let i = 0; i < 9; i++) { const x = gx - gw / 2 + 40 + i * (gw - 80) / 8; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - 110); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(gx - gw / 2 + 20, gy - 110); ctx.lineTo(gx + gw / 2 - 20, gy - 110); ctx.stroke();
    const sps = ["lion", "elephant", "penguin", "panda", "tortoise"];
    sps.forEach((id, i) => animal(D.species.find(s => s.id === id), W / 2 + (i - 2) * Math.min(170, W * 0.18), H * 0.82, Math.min(46, W * 0.05), t, "idle"));
    FX.box(ctx, W / 2 - Math.min(330, W * 0.45), H * 0.08, Math.min(660, W * 0.9), 120, 18); fill("rgba(255,250,235,.92)", 3);
    txt("WILD WARD CLINIC", W / 2, H * 0.08 + 58, { size: Math.min(52, W / 13), weight: 900, color: "#2f6a2a", line: "#fff8e0", width: 4 });
    txt("Zoo animal hospital · " + D.subtitle, W / 2, H * 0.08 + 94, { size: 16, color: "#6a5a3a", fit: Math.min(620, W * 0.85) });
    button(view, "start", "go", W / 2 - 120, H * 0.08 + 136, 240, 58, "START SHIFT", { size: 22 });
    ctx.globalAlpha = pulse(t); txt("Examine. Diagnose. Treat. Save the animals.", W / 2, H * 0.08 + 220, { size: 15, color: "#2f4a28", weight: 800, line: "#fff", width: 3 }); ctx.globalAlpha = 1;
    txt("SPACE / click to begin", W / 2, H - 16, { size: 12, color: "#2f4a28" });
  }

  function drawMenu(view, W, H, s, t) {
    clinicRoom(W, H);
    txt("CHOOSE YOUR VET", W / 2, H * 0.12, { size: 34, weight: 900, color: "#2f6a2a", line: "#fff", width: 4 });
    const cw = Math.min(170, (W - 60) / 3 - 14);
    D.vets.forEach((v, i) => {
      const x = W / 2 + (i - 1) * (cw + 20) - cw / 2, y = H * 0.18, h = Math.min(220, H * 0.3), sel = s._vetSel === v.id;
      FX.shadow(ctx, x + cw / 2, y + h + 4, cw * 0.45, 6, 0.25);
      FX.box(ctx, x, y, cw, h, 14); fill(sel ? "#fff6d8" : "rgba(255,255,255,.75)", sel ? 3 : 2);
      if (sel) { ctx.strokeStyle = "#e8b030"; ctx.lineWidth = 4; FX.box(ctx, x - 4, y - 4, cw + 8, h + 8, 16); ctx.stroke(); }
      vet(v.id, x + cw / 2, y + h * 0.42, Math.min(1.5, h / 150));
      txt("DR. " + v.name, x + cw / 2, y + h - 16, { size: 17, weight: 900, color: sel ? "#8a5a10" : "#3a4a34" });
      region(view, "vet", v.id, x, y, cw, h);
    });
    txt("DIFFICULTY", W / 2, H * 0.6, { size: 22, weight: 900, color: "#3a4a34" });
    D.difficulties.forEach((d, i) => {
      const bw = Math.min(180, W * 0.4), x = W / 2 + (i === 0 ? -bw - 10 : 10);
      button(view, "diff", d.id, x, H * 0.63, bw, 54, d.name + (d.hintBonus ? " (+hints)" : ""), { selected: s._diffSel === d.id, size: 16 });
    });
    button(view, "startGame", "go", W / 2 - 120, H * 0.78, 240, 56, "BEGIN SHIFT", { size: 22 });
    txt("←/→ or click to choose · SPACE to begin", W / 2, H * 0.92, { size: 13, color: "#4a6a5a" });
    void t;
  }

  function habitatPanel(hab, x, y, w, h) {
    const L = HAB_LOOK[hab.id] || HAB_LOOK.asia;
    ctx.save(); FX.box(ctx, x, y, w, h, 12); ctx.clip();
    ctx.fillStyle = FX.fade(ctx, 0, y, 0, y + h, [L.sky, L.sky, L.ground]); ctx.fillRect(x, y, w, h);
    const gy = y + h * 0.62;
    ctx.fillStyle = L.ground; ctx.beginPath(); ctx.moveTo(x, gy); ctx.quadraticCurveTo(x + w / 2, gy - 18, x + w, gy); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.fill();
    if (L.deco === "bamboo") for (let i = 0; i < 6; i++) { const bx = x + 10 + i * w / 6; ctx.fillStyle = "#6aa04a"; ctx.fillRect(bx, y + 20, 6, gy - y - 20); ctx.fillStyle = "#4a8030"; for (let j = 0; j < 4; j++) ctx.fillRect(bx - 1, y + 30 + j * 26, 8, 3); }
    if (L.deco === "water") { ctx.fillStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < 5; i++) { ctx.fillRect(x + 10 + i * w / 5, gy + 16 + (i % 2) * 14, w / 8, 3); } FX.disc(ctx, x + w * 0.15, gy - 4, w * 0.12, 10); ctx.fillStyle = "#9a9080"; ctx.fill(); }
    if (L.deco === "acacia") { for (const ax of [0.18, 0.85]) { ctx.fillStyle = "#6a4a2a"; ctx.fillRect(x + w * ax - 3, gy - 60, 6, 60); FX.disc(ctx, x + w * ax, gy - 64, 38, 12); ctx.fillStyle = "#6a8a3a"; ctx.fill(); } }
    if (L.deco === "ice") { for (const [ix, iw] of [[0.1, 0.25], [0.7, 0.22]]) { FX.poly(ctx, [x + w * ix, gy + 4, x + w * (ix + iw / 2), gy - 40, x + w * (ix + iw), gy + 4]); ctx.fillStyle = "#f8fcff"; ctx.fill(); ctx.strokeStyle = "#a8c8e0"; ctx.lineWidth = 1.5; ctx.stroke(); } }
    if (L.deco === "glass") { ctx.fillStyle = "rgba(255,255,255,.22)"; for (let i = 0; i < 4; i++) { FX.poly(ctx, [x + i * w / 4 + 10, y, x + i * w / 4 + 40, y, x + i * w / 4 - 20, y + h, x + i * w / 4 - 50, y + h]); ctx.fill(); } ctx.fillStyle = "#c8a070"; ctx.fillRect(x, gy - 8, w, 4); }
    if (L.deco === "jungle") for (let i = 0; i < 7; i++) { FX.disc(ctx, x + FX.rnd(i) * w, y + 14 + FX.rnd(i * 3) * 50, 30, 18); ctx.fillStyle = i % 2 ? "#3f7a30" : "#5a9a3e"; ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = "#6a4a2a"; ctx.lineWidth = 3; FX.box(ctx, x, y, w, h, 12); ctx.stroke();
    FX.box(ctx, x + 10, y - 10, Math.min(w - 20, hab.name.length * 8 + 26), 22, 11); fill("#fff6d8", 2);
    txt(hab.name, x + 23, y + 5, { size: 11, weight: 900, color: "#5a3a1a", align: "left", fit: w - 46 });
  }
  function drawHabitat(view, W, H, s, t) {
    sunnySky(W, H);
    ctx.fillStyle = "rgba(240,236,220,.55)"; ctx.fillRect(0, 0, W, H);
    // header
    FX.box(ctx, 10, 8, W - 20, 50, 12); fill("rgba(255,250,235,.95)", 2.5);
    if (W >= 600) txt("WILD WARD CLINIC", 26, 40, { size: Math.min(20, W / 30), weight: 900, color: "#2f6a2a", align: "left" });
    txt(`DAY ${s.day}`, W >= 600 ? W * 0.38 : W * 0.14, 40, { size: 16, weight: 900, color: "#5a3a1a" });
    txt(`${s.points} PTS`, W >= 600 ? W * 0.55 : W * 0.36, 40, { size: 18, weight: 900, color: "#3a8a3a" });
    const lost = s.deadCount, max = D.rules.maxLostAnimals;
    txt("LOST", W - 26 - max * 14 - 8, 40, { size: 11, weight: 900, color: "#6a5a4a", align: "right" });
    for (let i = 0; i < max; i++) { FX.disc(ctx, W - 26 - (max - 1 - i) * 14, 35, 5); ctx.fillStyle = i < lost ? "#d84a3a" : "rgba(0,0,0,.12)"; ctx.fill(); }
    const habs = D.habitats.filter(hb => s.animals.some(a => a.habitat === hb.id));
    const cols = W < 700 ? 2 : 4, rows = Math.ceil(habs.length / cols);
    const top = s.msgT > 0 && s.msg ? 110 : 82, bottom = 28, gx = 14, gy = 22;
    const pw = (W - 20 - (cols - 1) * gx) / cols, ph = (H - top - bottom - (rows - 1) * gy) / rows;
    if (s.msgT > 0 && s.msg) { const mw = Math.min(W - 40, 720); FX.box(ctx, W / 2 - mw / 2, 64, mw, 30, 15); fill("#2f4a28", 2); txt(s.msg, W / 2, 84, { size: 13, color: "#fff6d8", fit: mw - 20 }); }
    habs.forEach((hb, hi) => {
      const px = 10 + (hi % cols) * (pw + gx), py = top + Math.floor(hi / cols) * (ph + gy);
      habitatPanel(hb, px, py, pw, ph);
      const members = s.animals.filter(a => a.habitat === hb.id);
      const cw = (pw - 16) / members.length;
      members.forEach((a, i) => {
        const cx = px + 8 + i * cw, cy = py + 18, ch = ph - 26, sp = D.species.find(x => x.id === a.species);
        const clickable = a.status === "sick" || a.status === "hungry";
        const size = Math.min(cw * 0.34, ch * 0.3);
        if (clickable) { FX.glow(ctx, cx + cw / 2, cy + ch * 0.45, Math.min(cw, ch) * 0.6, a.status === "sick" ? "#ff6a55" : "#ffd060", 0.35 * pulse(t + i)); }
        animal(sp, cx + cw / 2, cy + ch * 0.48, size, t, a.status);
        const [label, col] = STATUS[a.status] || STATUS.idle;
        const nm = a.name.toUpperCase();
        FX.box(ctx, cx + 4, cy + ch - 34, cw - 8, 30, 8); fill(clickable ? "rgba(40,30,20,.88)" : "rgba(40,30,20,.65)", 1.5);
        txt(nm, cx + cw / 2, cy + ch - 21, { size: 10, weight: 900, color: "#fff6d8", fit: cw - 16 });
        txt(label, cx + cw / 2, cy + ch - 9, { size: 9, weight: 900, color: col, fit: cw - 16 });
        if (a.status === "sick") { FX.disc(ctx, cx + cw - 16, cy + 10, 11); fill("#ff6a55", 2); ctx.fillStyle = "#fff"; ctx.fillRect(cx + cw - 18, cy + 4, 4, 12); ctx.fillRect(cx + cw - 22, cy + 8, 12, 4); }
        if (a.status === "hungry") { FX.disc(ctx, cx + cw - 16, cy + 12, 11, 7); fill("#e8c96a", 2); FX.disc(ctx, cx + cw - 16, cy + 8, 6, 3); ctx.fillStyle = "#a85a2a"; ctx.fill(); }
        if (a.status === "treated") { FX.disc(ctx, cx + cw - 16, cy + 10, 11); fill("#7ee08a", 2); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + cw - 21, cy + 10); ctx.lineTo(cx + cw - 17, cy + 14); ctx.lineTo(cx + cw - 10, cy + 5); ctx.stroke(); }
        if (clickable) region(view, "animal", a.species, cx, cy, cw, ch);
      });
    });
    txt("Click a SICK animal to start a case · a HUNGRY animal to feed it", W / 2, H - 10, { size: 12, color: "#3a4a34", fit: W - 20 });
  }

  // ---------- tools ----------
  function toolIcon(id, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const metal = "#c8d0dc";
    switch (id) {
      case "glove": FX.poly(ctx, [-8, 10, -9, -4, -6, -10, -3, -4, -2, -12, 1, -4, 3, -11, 5, -3, 8, -8, 9, 2, 6, 10]); fill("#8ad0f0", 1.5); break;
      case "stethoscope": ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7, -10); ctx.quadraticCurveTo(-8, 4, 0, 4); ctx.quadraticCurveTo(8, 4, 7, -10); ctx.moveTo(0, 4); ctx.lineTo(0, 8); ctx.stroke(); FX.disc(ctx, 0, 10, 4); fill(metal, 1.5); break;
      case "testsyringe": case "medsyringe": ctx.save(); ctx.rotate(-0.7); FX.box(ctx, -10, -3, 16, 6, 2); fill("#f4f8fc", 1.5); FX.box(ctx, -10, -3, 8, 6, 1); ctx.fillStyle = id === "testsyringe" ? "#d84a4a" : "#4aa0d8"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(13, 0); ctx.moveTo(-10, 0); ctx.lineTo(-14, 0); ctx.moveTo(-14, -4); ctx.lineTo(-14, 4); ctx.stroke(); ctx.restore(); break;
      case "xray": FX.box(ctx, -10, -11, 20, 22, 3); fill("#2a3a50", 1.5); ctx.strokeStyle = "#e0f0ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, 7); for (const yy of [-4, 0, 4]) { ctx.moveTo(-5, yy); ctx.lineTo(5, yy); } ctx.stroke(); break;
      case "sponge": FX.box(ctx, -10, -6, 20, 12, 4); fill("#f0d860", 1.5); ctx.fillStyle = "#c8a830"; for (const [a, b] of [[-5, -2], [2, 1], [6, -2], [-2, 3]]) { FX.disc(ctx, a, b, 1.5); ctx.fill(); } break;
      case "clippers": case "scissors": ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(8, -10); ctx.moveTo(6, 8); ctx.lineTo(-8, -10); ctx.stroke(); ctx.strokeStyle = metal; ctx.lineWidth = 1.5; ctx.stroke(); for (const sx of [-6, 6]) { FX.disc(ctx, sx, 10, 3.5); ctx.strokeStyle = id === "clippers" ? "#d84a4a" : "#4a7ad8"; ctx.lineWidth = 2; ctx.stroke(); } break;
      case "oralmed": FX.box(ctx, -10, -4, 20, 8, 4); fill("#f4f4f4", 1.5); FX.box(ctx, -10, -4, 10, 8, 4); ctx.fillStyle = "#e86a6a"; ctx.fill(); break;
      case "topmed": FX.box(ctx, -6, -6, 12, 16, 3); fill("#7ac0a0", 1.5); FX.box(ctx, -3, -11, 6, 6, 2); fill("#f4f4f4", 1.2); break;
      case "iv": FX.box(ctx, -7, -12, 14, 14, 4); fill("rgba(160,210,255,.9)", 1.5); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(0, 8, 6, 12); ctx.stroke(); break;
      case "forceps": case "forceps_special": ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, 11); ctx.lineTo(-1, -11); ctx.moveTo(2, 11); ctx.lineTo(1, -11); ctx.stroke(); ctx.strokeStyle = id === "forceps" ? metal : "#e8c96a"; ctx.lineWidth = 1.8; ctx.stroke(); break;
      case "scalpel": ctx.save(); ctx.rotate(-0.7); FX.box(ctx, -12, -2, 14, 4, 2); fill("#4a5a6a", 1.2); FX.poly(ctx, [2, -2, 12, 0, 2, 3]); fill(metal, 1.2); ctx.restore(); break;
      case "suture": ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI * 0.2, Math.PI * 1.2); ctx.stroke(); ctx.strokeStyle = "#5a8ad8"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, -5); ctx.quadraticCurveTo(-12, 8, 4, 10); ctx.stroke(); break;
      case "bandage": ctx.save(); ctx.rotate(-0.6); FX.box(ctx, -12, -5, 24, 10, 4); fill("#f0c8a0", 1.5); FX.box(ctx, -4, -5, 8, 10, 1); ctx.fillStyle = "#f8f0e8"; ctx.fill(); ctx.restore(); break;
      default: FX.disc(ctx, 0, 0, 8); fill(metal, 1.5);
    }
    ctx.restore();
  }

  function drawCase(view, W, H, s, t) {
    const c = s.case;
    if (!c) return;
    const def = D.cases.find(x => x.id === c.defId), sp = D.species.find(x => x.id === def.species);
    clinicRoom(W, H);
    FX.box(ctx, 10, 8, W - 20, 46, 12); fill("rgba(255,250,235,.96)", 2.5);
    txt(`CASE ${def.title.toUpperCase()} — ${sp.name.toUpperCase()}`, 26, 37, { size: 16, weight: 900, color: "#2f6a2a", align: "left", fit: W * 0.5 });
    txt(`${s.points} PTS (+${c.casePoints} this case)`, W - 26, 37, { size: 13, weight: 900, color: "#3a8a3a", align: "right" });
    const phases = ["EXAMINE", "DIAGNOSE", "TREAT"], pi = c.phase === "examine" ? 0 : c.phase === "diagnose" ? 1 : 2;
    const narrow = W < 700;
    const pillW = narrow ? (W - 32) / 3 : 130, pillGap = narrow ? 6 : 10;
    phases.forEach((p, i) => {
      const x = W / 2 - (pillW * 3 + pillGap * 2) / 2 + i * (pillW + pillGap), on = i === pi, done = i < pi;
      FX.box(ctx, x, 62, pillW, 28, 14); fill(on ? "#e8c96a" : done ? "#7ee08a" : "rgba(255,255,255,.7)", 1.8);
      txt((done ? "✓ " : `${i + 1}. `) + p, x + pillW / 2, 81, { size: 12, weight: 900, color: on || done ? "#2a1e08" : "#6a7a70" });
    });
    // exam table and animal
    // tool tray layout: one row on wide screens, two rows on narrow ones
    const rows = narrow ? 2 : 1, perRow = Math.ceil(D.tools.length / rows), tileH = narrow ? 52 : 70;
    const tw = Math.min(86, (W - 40) / perRow - 6), trayTop = H - rows * (tileH + 6) - 8;
    const barY = trayTop - 46;
    const as = narrow ? Math.min(W * 0.28, H * 0.13) : Math.min(W, H) * 0.22;
    const ax = narrow ? W / 2 : W * 0.32, ay = narrow ? 104 + as * 1.05 : H * 0.48;
    FX.box(ctx, ax - as * 1.25, ay + as * 0.55, as * 2.5, as * 0.18, 8); fill("#c8d0dc", 2.5);
    for (const lx of [-1, 1]) { FX.box(ctx, ax + lx * as - 6, ay + as * 0.7, 12, H * 0.62 - ay - as * 0.7 + 30, 3); fill("#9aa4b0", 2); }
    FX.box(ctx, ax - as * 1.15, ay + as * 0.45, as * 2.3, as * 0.14, 6); fill("#7ac0b0", 2);
    FX.glow(ctx, ax, ay - as * 1.3, as * 1.4, "#fff8e0", 0.4);
    animal(sp, ax, ay, as * 0.8, t, "sick");
    if (c.phase !== "done") {
      for (const pid of Object.keys(PART_POS)) {
        if (!D.parts.find(p => p.id === pid)) continue;
        const [fx, fy] = PART_POS[pid];
        const hx = ax - as * 0.9 + fx * as * 1.8, hy = ay - as * 0.9 + fy * as * 1.8;
        FX.disc(ctx, hx, hy, 7); ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fill(); ctx.strokeStyle = "#2a8ac0"; ctx.lineWidth = 2; ctx.stroke();
        FX.disc(ctx, hx, hy, 2.5); ctx.fillStyle = "#2a8ac0"; ctx.fill();
        region(view, "part", pid, hx - 12, hy - 12, 24, 24);
      }
    }
    // clipboard
    const px = narrow ? 10 : W * 0.58, pw = narrow ? W - 20 : W * 0.4;
    const py0 = narrow ? ay + as * 1.05 + 16 : 100, ph = narrow ? barY - 12 - py0 : H - 240;
    FX.box(ctx, px, py0, pw, ph, 12); fill("#b8864a", 2.5);
    FX.box(ctx, px + 10, py0 + 14, pw - 20, ph - 22, 6); fill("#fffcf2", 1.5);
    FX.box(ctx, px + pw / 2 - 40, py0 - 6, 80, 22, 6); fill("#c0c8d4", 2);
    ctx.save(); ctx.beginPath(); ctx.rect(px + 10, py0 + 14, pw - 20, ph - 22); ctx.clip();
    let py = py0 + 42;
    const head = c.phase === "examine" ? "EXAMINE THE ANIMAL" : c.phase === "diagnose" ? "CHOOSE DIAGNOSIS" : "TREATMENT";
    txt(head, px + pw / 2, py, { size: 16, weight: 900, color: "#2f6a2a" }); py += 22;
    ctx.strokeStyle = "rgba(80,120,180,.25)"; ctx.lineWidth = 1; for (let ly = py + 4; ly < py0 + ph - 10; ly += 22) { ctx.beginPath(); ctx.moveTo(px + 20, ly); ctx.lineTo(px + pw - 20, ly); ctx.stroke(); }
    if (c.phase === "examine") {
      txt("Pick a tool below, then click a body part.", px + pw / 2, py, { size: 12, color: "#6a7a70" }); py += 22;
      const clues = def.clues.filter(cl => c.cluesFound[cl.text]);
      clues.forEach(cl => {
        const part = D.parts.find(p => p.id === cl.part), tool = D.tools.find(x => x.id === cl.tool);
        toolIcon(cl.tool, px + 32, py + 8, 0.8);
        py = wrap(`${tool.name} on ${part.name}: ${cl.text}`, px + 48, py, pw - 70, 16, "#2a2a2a") + 10;
      });
      if (!clues.length) py = wrap("No findings yet — try the diagnostic tools (stethoscope, test syringe, X-Ray).", px + 24, py, pw - 48, 16, "#8a8a80") + 8;
      if (s.msgT > 0 && s.msg) wrap(s.msg, px + 24, py + 6, pw - 48, 16, "#a8661a");
    } else if (c.phase === "diagnose") {
      txt("What is wrong with this animal?", px + pw / 2, py, { size: 13, color: "#3a3a3a" }); py += 14;
      D.diagnoses.forEach((dn, i) => {
        const bw = (pw - 50) / 2, bx = px + 20 + (i % 2) * (bw + 10), by = py + Math.floor(i / 2) * 40;
        button(view, "diagnosis", dn, bx, by, bw, 32, dn, { size: 12, bold: false });
      });
      py += Math.ceil(D.diagnoses.length / 2) * 40 + 8;
      if (s.msgT > 0 && s.msg) wrap(s.msg, px + 24, py, pw - 48, 16, "#c0392b");
    } else {
      const task = def.tasks[c.taskIdx];
      if (task) {
        const tool = D.tools.find(x => x.id === task.tool), part = D.parts.find(p => p.id === task.part);
        txt(`TASK ${c.taskIdx + 1}/${def.tasks.length}`, px + pw / 2, py, { size: 12, weight: 900, color: "#6a7a70" }); py += 30;
        toolIcon(task.tool, px + pw / 2, py + 4, 1.6); py += 36;
        txt(`Use the ${tool.name}`, px + pw / 2, py, { size: 18, weight: 900, color: "#2a2a2a", fit: pw - 40 }); py += 26;
        txt(`on the ${part.name}`, px + pw / 2, py, { size: 18, weight: 900, color: "#a8661a", fit: pw - 40 }); py += 28;
        txt("Pick the tool, click the body part,", px + pw / 2, py, { size: 12, color: "#6a7a70" }); py += 16;
        txt("then hit SPACE in the green zone.", px + pw / 2, py, { size: 12, color: "#6a7a70" }); py += 24;
        const max = D.rules.maxFailedTreatments;
        txt("Failed attempts", px + pw / 2 - 8, py, { size: 12, weight: 900, color: "#6a5a4a", align: "right" });
        for (let i = 0; i < max; i++) { FX.disc(ctx, px + pw / 2 + 6 + i * 16, py - 4, 6); ctx.fillStyle = i < c.failedAttempts ? "#d84a3a" : "rgba(0,0,0,.12)"; ctx.fill(); }
        py += 20;
        const total = def.tasks.length * D.rules.timePerTask * D.difficulties.find(d => d.id === s.diff).timeMul;
        FX.bar(ctx, px + 30, py, pw - 60, 8, Math.max(0, c.timeLeft / total), c.timeLeft < 8 ? ["#ff8a80", "#c62828"] : ["#b9f6ca", "#2e7d32"]);
        txt(`${Math.max(0, Math.ceil(c.timeLeft))}s left`, px + pw / 2, py + 24, { size: 12, weight: 800, color: "#6a7a70" }); py += 34;
      } else txt("All tasks complete!", px + pw / 2, py + 20, { size: 20, weight: 900, color: "#2e7d32" });
      if (s.msgT > 0 && s.msg) wrap(s.msg, px + 24, py + 8, pw - 48, 16, c.failedAttempts >= 3 ? "#c0392b" : "#a8661a");
    }
    ctx.restore();
    if (c.pendingBar) meter(W / 2, narrow ? barY - 44 : H - 120, narrow ? W - 50 : W * 0.5, c.pendingBar.marker || 0, "SPACE in the green!");
    // tool tray
    const total = perRow * (tw + 6);
    FX.box(ctx, W / 2 - total / 2 - 10, trayTop - 8, total + 14, rows * (tileH + 6) + 10, 12); fill("rgba(60,80,76,.9)", 2);
    D.tools.forEach((tool, ti) => {
      const tx = W / 2 - total / 2 + (ti % perRow) * (tw + 6), ty = trayTop + Math.floor(ti / perRow) * (tileH + 6);
      const sel = s._tool === tool.id, off = c.phase === "diagnose";
      ctx.globalAlpha = off ? 0.45 : 1;
      FX.box(ctx, tx, ty, tw, tileH, 8); fill(sel ? "#fff3c0" : "#f4f8f6", sel ? 2.5 : 1.5);
      if (sel) { ctx.strokeStyle = "#e8b030"; ctx.lineWidth = 3; ctx.stroke(); }
      toolIcon(tool.id, tx + tw / 2, ty + tileH * 0.37, Math.min(1.3, tw / 40));
      txt(tool.name.split(" ")[0], tx + tw / 2, ty + tileH - 10, { size: 10, weight: 800, color: "#2a3a34", fit: tw - 6 });
      ctx.globalAlpha = 1;
      if (!off) region(view, "tool", tool.id, tx, ty, tw, tileH);
    });
    button(view, "exitCase", "exit", W - 110, barY, 96, 34, "EXIT CASE", { size: 12 });
    const cur = D.tools.find(x => x.id === s._tool);
    FX.box(ctx, 14, barY, Math.min(200, W - 140), 34, 10); fill("rgba(255,250,235,.95)", 2);
    if (cur) toolIcon(cur.id, 34, barY + 17, 0.8);
    txt(cur ? cur.name : "No tool picked", cur ? 50 : 14 + Math.min(200, W - 140) / 2, barY + 22, { size: 12, weight: 900, color: "#2a3a34", align: cur ? "left" : "center", fit: Math.min(150, W - 180) });
  }
  function meter(cx, y, w, marker, label) {
    const x = cx - w / 2;
    FX.box(ctx, x - 12, y - 40, w + 24, 76, 12); fill("rgba(20,30,26,.92)", 2);
    txt(label, cx, y - 16, { size: 15, weight: 900, color: "#ffe9a0" });
    FX.box(ctx, x, y, w, 22, 8); fill("#3a2a4a", 2);
    FX.box(ctx, x + w * 0.36, y + 2, w * 0.28, 18, 6); ctx.fillStyle = "#43a047"; ctx.fill();
    FX.box(ctx, x + w * 0.5 - 1, y + 2, 2, 18, 1); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fill();
    FX.box(ctx, x + w * marker - 4, y - 6, 8, 34, 3); fill("#ff6a55", 1.5);
  }
  function wrap(str, x, y, maxW, lh, color) {
    ctx.fillStyle = color; ctx.font = `13px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    const words = String(str).split(" "); let line = "", yy = y + 12;
    for (const w of words) { const tt = line ? line + " " + w : w; if (ctx.measureText(tt).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = w; } else line = tt; }
    if (line) ctx.fillText(line, x, yy);
    return yy + 4;
  }

  function food(id, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (id === "fish") { FX.disc(ctx, 0, 0, 14, 7); fill("#8ab0d0", 1.5); FX.poly(ctx, [-12, 0, -20, -7, -20, 7]); fill("#8ab0d0", 1.5); ctx.fillStyle = INK; FX.disc(ctx, 8, -2, 1.5); ctx.fill(); }
    else if (id === "meat") { FX.disc(ctx, 2, 0, 12, 9); fill("#c8504a", 1.5); FX.disc(ctx, 4, -1, 5, 3); ctx.fillStyle = "#f0d0c0"; ctx.fill(); ctx.strokeStyle = "#f4f0e8"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(-18, 8); ctx.stroke(); }
    else if (id === "grain") { FX.poly(ctx, [-10, 10, -12, -4, 0, -10, 12, -4, 10, 10]); fill("#c8a060", 1.5); ctx.fillStyle = "#f0d890"; for (let i = 0; i < 5; i++) { FX.disc(ctx, -6 + i * 3, -9 + (i % 2) * 2, 2); ctx.fill(); } }
    else if (id === "hay") { ctx.strokeStyle = "#d8b850"; ctx.lineWidth = 2; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 2, 10); ctx.lineTo(i * 3.5, -10); ctx.stroke(); } FX.box(ctx, -10, -1, 20, 4, 1); fill("#a85a2a", 1); }
    else { ctx.strokeStyle = "#8a6a2a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -12); ctx.stroke(); ctx.fillStyle = "#e8c870"; for (let i = 0; i < 8; i++) { FX.disc(ctx, (i % 2 ? 4 : -4), -10 + i * 2.6, 2.6); ctx.fill(); } }
    ctx.restore();
  }
  function drawFeed(view, W, H, s, t) {
    const f = s.feed;
    if (!f) return;
    const a = s.animals.find(x => x.species === f.species), sp = D.species.find(x => x.id === f.species);
    const hab = D.habitats.find(h => h.id === a.habitat) || D.habitats[0];
    habitatPanel(hab, 10, 10, W - 20, H - 20);
    FX.box(ctx, W / 2 - 220, 30, 440, 76, 14); fill("rgba(255,250,235,.95)", 2.5);
    txt("FEEDING TIME", W / 2, 64, { size: 30, weight: 900, color: "#2f6a2a" });
    txt(`${a.name} is hungry!`, W / 2, 92, { size: 16, color: "#5a3a1a" });
    const as = Math.min(W, H) * 0.16;
    animal(sp, W / 2, H * 0.47, as, t, "hungry");
    FX.disc(ctx, W / 2 + as * 1.3, H * 0.47 + as * 0.5, as * 0.35, as * 0.12); fill("#8a6a4a", 2);
    if (f.phase === "choose") {
      const bw = Math.min(120, (W - 60) / D.foods.length - 14), gap = 14, total = D.foods.length * bw + (D.foods.length - 1) * gap;
      FX.box(ctx, W / 2 - total / 2 - 16, H * 0.7, total + 32, H * 0.22, 14); fill("rgba(255,250,235,.92)", 2.5);
      txt("What should you offer?", W / 2, H * 0.7 + 26, { size: 17, weight: 900, color: "#3a3a2a" });
      D.foods.forEach((fd, i) => {
        const bx = W / 2 - total / 2 + i * (bw + gap), by = H * 0.78;
        FX.box(ctx, bx, by, bw, 56, 10); fill("#f4f8f0", 2);
        food(fd.id, bx + bw / 2, by + 20, 1);
        txt(fd.name, bx + bw / 2, by + 48, { size: 12, weight: 900, color: "#2a3a24" });
        region(view, "food", fd.id, bx, by, bw, 56);
      });
    } else if (f.phase === "throw") {
      if (f.food) food(f.food, W / 2 - as * 1.8, H * 0.6, 1.6);
      meter(W / 2, H * 0.82, W * 0.5, f.marker || 0, "TIME THE THROW — SPACE when the marker is centered!");
    }
    if (f.result) {
      const msgs = { caught: "Caught! +50 points", dropped: "Dropped...", refused: "Refused!" };
      txt(msgs[f.result] || "", W / 2, H * 0.62, { size: 28, weight: 900, color: f.result === "caught" ? "#2e7d32" : "#c0392b", line: "#fff", width: 5 });
    }
  }

  function drawGameOver(view, W, H, s, t) {
    ctx.fillStyle = "rgba(10,16,10,.82)"; ctx.fillRect(0, 0, W, H);
    const w = Math.min(560, W - 30), h = 300, x = W / 2 - w / 2, y = H / 2 - h / 2 - 20;
    FX.box(ctx, x, y, w, h, 18); fill("#fffcf2", 3);
    txt("GAME OVER", W / 2, y + 62, { size: 46, weight: 900, color: "#c0392b" });
    txt(`${s.deadCount} animals lost — the zoo closes its doors.`, W / 2, y + 104, { size: 17, color: "#3a3a2a", fit: w - 30 });
    txt(`Final score: ${s.points}`, W / 2, y + 144, { size: 24, weight: 900, color: "#a8661a" });
    txt(`Days worked: ${s.day}   Cases completed: ${s.casesDone}`, W / 2, y + 176, { size: 14, color: "#6a7a70" });
    button(view, "restart", "again", W / 2 - 110, y + 204, 220, 54, "NEW SHIFT", { size: 20 });
    void t;
  }

  function render(c, view, s, screen) {
    ctx = c;
    view.regions = [];
    const W = view.w(), H = view.h();
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now; v.t += v.dt; v.calm = calmQuery.matches;
    const ratio = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
    v.k = ratio; v.x = 0; v.y = 0; v.w = W; v.h = H;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.globalAlpha = 1; ctx.lineJoin = "round"; ctx.lineCap = "round";
    const t = v.t;
    if (screen === "title") { drawTitle(view, W, H, t); return; }
    if (screen === "menu") { drawMenu(view, W, H, s, t); return; }
    if (screen === "case" && s.case) { drawCase(view, W, H, s, t); return; }
    if (screen === "feed" && s.feed) { drawFeed(view, W, H, s, t); return; }
    if (screen === "gameover" || (s && s.status === "gameover")) { if (s.animals) drawHabitat({ regions: [] }, W, H, s, t); drawGameOver(view, W, H, s, t); return; }
    drawHabitat(view, W, H, s.animals ? s : { animals: [], day: 1, points: 0, deadCount: 0, msg: "", msgT: 0 }, t);
  }

  root.GF_RENDER = { init, render };
})(typeof window !== "undefined" ? window : globalThis);
