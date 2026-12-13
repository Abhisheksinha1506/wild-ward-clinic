/*
   Collects clickable regions each frame for game.js hit-testing. */
(function (root) {
  "use strict";
  const D = root.GF_DATA;
  const C = D.colors;

  function init(canvas) {
    const ctx = canvas.getContext("2d");
    function fit() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();
    window.addEventListener("resize", fit);
    return { ctx, fit, w: () => canvas.clientWidth, h: () => canvas.clientHeight, regions: [] };
  }

  function text(ctx, str, x, y, size, color, align, bold) {
    ctx.font = (bold ? "bold " : "") + size + "px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = color || C.ink;
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  }

  function region(view, type, id, x, y, w, h) {
    view.regions.push({ type, id, x, y, w, h });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  function panel(ctx, x, y, w, h, opts) {
    opts = opts || {};
    const r = opts.r == null ? 10 : opts.r;
    ctx.save();
    roundRect(ctx, x, y, w, h, r);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, opts.top || "#31482a");
    g.addColorStop(1, opts.bottom || "#243a1e");
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = opts.border || "rgba(160,200,140,0.25)";
    ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }

  function button(ctx, view, type, id, x, y, w, h, label, opts) {
    opts = opts || {};
    const sel = opts.selected;
    ctx.save();
    if (sel) {
      ctx.shadowColor = "rgba(232,201,106,0.55)"; ctx.shadowBlur = 14;
    }
    const g = ctx.createLinearGradient(x, y, x, y + h);
    if (sel) { g.addColorStop(0, "#ffe9a0"); g.addColorStop(1, "#e8b84a"); }
    else if (opts.disabled) { g.addColorStop(0, "#1c2a18"); g.addColorStop(1, "#16220f"); }
    else { g.addColorStop(0, "#3a522f"); g.addColorStop(1, "#2a4022"); }
    roundRect(ctx, x, y, w, h, 9); ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = sel ? "#fff" : opts.disabled ? "#2a3a24" : "rgba(200,230,180,0.4)";
    ctx.lineWidth = sel ? 3 : 1;
    roundRect(ctx, x, y, w, h, 9); ctx.stroke();
    // subtle top highlight
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    roundRect(ctx, x + 2, y + 2, w - 4, h * 0.4, 7); ctx.fill();
    text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 14,
         opts.disabled ? C.dim : (sel ? "#1a1408" : C.ink), "center", opts.bold);
    ctx.restore();
    if (!opts.disabled) region(view, type, id, x, y, w, h);
  }

  /* ---------- shared backdrop ---------- */

  function clinicBg(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2c4423"); g.addColorStop(0.6, "#243a1c"); g.addColorStop(1, "#1a2a14");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // tile floor hint
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    for (let y = H * 0.75; y < H; y += 26)
      for (let x = (y / 26 | 0) % 2 * 26; x < W; x += 52)
        ctx.fillRect(x, y, 50, 24);
  }

  /* ---------- SCREENS ---------- */

  function drawTitle(ctx, view, W, H) {
    clinicBg(ctx, W, H);
    // soft sky window glow
    const wg = ctx.createRadialGradient(W / 2, H * 0.3, 20, W / 2, H * 0.3, W * 0.45);
    wg.addColorStop(0, "rgba(232,230,200,0.14)"); wg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = wg; ctx.fillRect(0, 0, W, H);
    // zoo skyline silhouette
    ctx.fillStyle = "rgba(10,20,8,0.55)";
    for (let i = 0; i < 6; i++) {
      const bw = 60 + (i % 3) * 30;
      const bx = i * (W / 6) + 10;
      const yTop = H * 0.62 - (bw * 0.4 + H * 0.4);
      ctx.fillRect(bx, yTop, bw, H * 0.62 - yTop);
      ctx.beginPath(); ctx.moveTo(bx - 5, yTop);
      ctx.lineTo(bx + 10 + bw / 2, yTop - 30);
      ctx.lineTo(bx + 15 + bw, yTop); ctx.fill();
    }
    // ground strip
    ctx.fillStyle = "rgba(12,24,8,0.7)"; ctx.fillRect(0, H * 0.86, W, H * 0.14);
    // cross badge
    ctx.save(); ctx.translate(W / 2, H * 0.14);
    ctx.fillStyle = "#e8f0e0";
    roundRect(ctx, -34, -34, 68, 68, 16); ctx.fill();
    ctx.strokeStyle = C.accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = C.bad;
    ctx.fillRect(-8, -22, 16, 44); ctx.fillRect(-22, -8, 44, 16);
    ctx.restore();
    text(ctx, "WILD WARD CLINIC", W / 2, H * 0.2, 54, C.accent, "center", true);
    text(ctx, "Zoo animal hospital", W / 2, H * 0.28, 24, C.ink);
    text(ctx, "Every animal needs a good doctor", W / 2, H * 0.35, 16, C.dim);
    text(ctx, "Examine. Diagnose. Treat. Save the animals.", W / 2, H * 0.42, 16, C.good);
    button(ctx, view, "start", "go", W / 2 - 110, H * 0.55, 220, 54, "START SHIFT", { size: 22, bold: true });
    const pu = 0.55 + 0.45 * Math.sin(performance.now() / 400);
    ctx.globalAlpha = pu;
    text(ctx, "SPACE / click to begin", W / 2, H * 0.85, 15, C.dim);
    ctx.globalAlpha = 1;
  }

  function drawMenu(ctx, view, W, H, s) {
    clinicBg(ctx, W, H);
    text(ctx, "CHOOSE YOUR VET", W / 2, H * 0.14, 34, C.accent, "center", true);
    // vet cards
    D.vets.forEach((v, i) => {
      const x = W / 2 - 200 + i * 140;
      const y = H * 0.24, w = 120, h = 110;
      panel(ctx, x, y, w, h, { top: s._vetSel === v.id ? "#4a5a34" : "#31482a" });
      if (s._vetSel === v.id) {
        ctx.save(); ctx.shadowColor = "rgba(232,201,106,0.6)"; ctx.shadowBlur = 16;
        roundRect(ctx, x, y, w, h, 10); ctx.strokeStyle = "#ffe9a0"; ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      }
      // avatar circle
      ctx.fillStyle = ["#7a9ac8", "#c88a5a", "#8ac88a"][i];
      ctx.beginPath(); ctx.arc(x + w / 2, y + 32, 20, 0, 7); ctx.fill();
      ctx.fillStyle = "#1a2a14";
      ctx.beginPath(); ctx.arc(x + w / 2, y + 26, 9, 0, 7); ctx.fill(); // hair
      text(ctx, v.name, x + w / 2, y + 82, 20, C.ink, "center", true);
      region(view, "vet", v.id, x, y, w, h);
    });
    text(ctx, "DIFFICULTY", W / 2, H * 0.5, 26, C.ink, "center", true);
    D.difficulties.forEach((d, i) => {
      const x = W / 2 - 160 + i * 170;
      button(ctx, view, "diff", d.id, x, H * 0.56, 150, 60,
             d.name + (d.hintBonus ? " (+hints)" : ""), { selected: s._diffSel === d.id, size: 16 });
    });
    button(ctx, view, "startGame", "go", W / 2 - 110, H * 0.78, 220, 54, "BEGIN", { size: 22, bold: true });
    text(ctx, "←/→ or click to choose · SPACE to begin", W / 2, H * 0.9, 14, C.dim);
  }

  const STATUS_ICON = { idle: "·", sick: "🦠", treated: "✔", dead: "✝", hungry: "🍖" };

  const HAB_BG = {
    arctic1: "#1c2c3a", arctic2: "#20344a", africa1: "#3a3418", africa2: "#33291a",
    asia: "#1e3420", indomalaya: "#2c3a1e", reptile: "#24382a", pacific: "#1c3040"
  };

  function drawHabitat(ctx, view, W, H, s) {
    clinicBg(ctx, W, H);
    // header bar
    const hg = ctx.createLinearGradient(0, 0, 0, 64);
    hg.addColorStop(0, "#16240f"); hg.addColorStop(1, "#22341a");
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = "rgba(232,201,106,0.5)"; ctx.fillRect(0, 63, W, 1);
    text(ctx, "WILD WARD CLINIC — DAY " + s.day, 20, 32, 22, C.accent, "left", true);
    text(ctx, "POINTS " + s.points, W / 2, 32, 20, C.good, "center", true);
    text(ctx, "LOST " + s.deadCount + "/" + D.rules.maxLostAnimals, W - 20, 32, 18, s.deadCount >= 5 ? C.bad : C.ink, "right", true);
    if (s.msgT > 0 && s.msg) {
      ctx.globalAlpha = Math.min(1, s.msgT);
      text(ctx, s.msg, W / 2, 52, 14, C.accent);
      ctx.globalAlpha = 1;
    }

    // group animals by habitat, render sections
    let y = 84;
    for (const hab of D.habitats) {
      const members = s.animals.filter(a => a.habitat === hab.id);
      if (!members.length) continue;
      // habitat band
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      roundRect(ctx, 12, y - 4, W - 24, 20, 6); ctx.fill();
      text(ctx, hab.name, 22, y + 6, 14, "#cfe0b8", "left", true);
      y += 24;
      const cols = 5, cw = (W - 40) / cols, ch = 96;
      members.forEach((a, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const x = 20 + col * cw, yy = y + row * (ch + 10);
        const clickable = a.status === "sick" || a.status === "hungry";
        const dead = a.status === "dead";
        // card
        panel(ctx, x, yy, cw - 10, ch, {
          top: dead ? "#181818" : a.status === "sick" ? "#4a3a1c" : a.status === "hungry" ? "#33481c" : "#31482a",
          bottom: dead ? "#0e0e0e" : a.status === "sick" ? "#2e2412" : a.status === "hungry" ? "#1e2e10" : "#243a1e",
          border: clickable ? "rgba(232,201,106,0.7)" : "rgba(160,200,140,0.2)"
        });
        if (clickable) {
          ctx.save(); ctx.shadowColor = "rgba(232,201,106,0.5)"; ctx.shadowBlur = 10;
          roundRect(ctx, x, yy, cw - 10, ch, 8); ctx.strokeStyle = C.accent; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();
        }
        const sp = D.species.find(x => x.id === a.species);
        // habitat tint behind icon
        ctx.fillStyle = HAB_BG[hab.id] || "#243620";
        ctx.beginPath(); ctx.arc(x + (cw - 10) / 2, yy + 34, 26, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 1; ctx.stroke();
        drawAnimalIcon(ctx, x + (cw - 10) / 2, yy + 34, dead ? 22 : 30, sp, dead);
        text(ctx, a.name.toUpperCase(), x + (cw - 10) / 2, yy + 64, 11, dead ? "#777" : C.ink);
        const stCol = a.status === "sick" ? C.bad : a.status === "dead" ? "#666" : a.status === "hungry" ? "#e8c96a" : C.dim;
        text(ctx, (STATUS_ICON[a.status] || "") + " " + a.status.toUpperCase(), x + (cw - 10) / 2, yy + 82, 10, stCol);
        if (clickable) region(view, "animal", a.species, x, yy, cw - 10, ch);
      });
      y += Math.ceil(members.length / cols) * (ch + 10) + 14;
    }
    text(ctx, "Click a 🦠 sick animal to start a case · 🍖 hungry animal to feed", W / 2, H - 14, 13, C.dim);
  }

  function drawAnimalIcon(ctx, x, y, size, sp, dead) {
    if (!sp) return;
    ctx.save(); ctx.translate(x, y);
    if (dead) ctx.globalAlpha = 0.45;
    const col = sp.color;
    const dk = shade(col, -45);
    const eyeY = -size * 0.28;
    if (sp.shape === "bird") {
      // body
      const bg = ctx.createLinearGradient(0, -size * 0.6, 0, size * 0.6);
      bg.addColorStop(0, col); bg.addColorStop(1, dk);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(0, 0, size * 0.7, size * 0.55, 0, 0, 7); ctx.fill();
      // wing
      ctx.fillStyle = dk;
      ctx.beginPath(); ctx.ellipse(-size * 0.15, size * 0.08, size * 0.4, size * 0.28, 0.3, 0, 7); ctx.fill();
      // head
      ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.3, size * 0.3, 0, 7); ctx.fill();
      // beak
      ctx.fillStyle = "#e8a02a";
      ctx.beginPath(); ctx.moveTo(size * 0.8, -size * 0.3); ctx.lineTo(size * 1.05, -size * 0.22); ctx.lineTo(size * 0.8, -size * 0.15); ctx.fill();
      // eye
      ctx.fillStyle = "#101408";
      ctx.beginPath(); ctx.arc(size * 0.62, -size * 0.36, size * 0.06, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(size * 0.63, -size * 0.37, size * 0.02, 0, 7); ctx.fill();
    } else if (sp.shape === "tortoise") {
      // shell dome
      const sg = ctx.createLinearGradient(0, -size * 0.6, 0, size * 0.6);
      sg.addColorStop(0, col); sg.addColorStop(1, dk);
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(0, size * 0.05, size * 0.8, size * 0.55, 0, 0, 7); ctx.fill();
      // shell pattern
      ctx.strokeStyle = dk; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, size * 0.05, size * 0.5, size * 0.3, 0, 0, 7); ctx.stroke();
      // head
      ctx.fillStyle = "#5a7a4a";
      ctx.beginPath(); ctx.arc(size * 0.75, -size * 0.15, size * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "#101408";
      ctx.beginPath(); ctx.arc(size * 0.82, -size * 0.22, size * 0.05, 0, 7); ctx.fill();
      // legs
      ctx.fillStyle = dk;
      for (const lx of [-0.45, 0.35]) ctx.fillRect(size * lx, size * 0.45, size * 0.2, size * 0.3);
    } else if (sp.shape === "croc" || sp.shape === "lizard") {
      const bg2 = ctx.createLinearGradient(0, -size * 0.4, 0, size * 0.5);
      bg2.addColorStop(0, col); bg2.addColorStop(1, dk);
      ctx.fillStyle = bg2;
      ctx.beginPath(); ctx.ellipse(-size * 0.1, 0, size * 0.9, size * 0.35, 0, 0, 7); ctx.fill();
      // tail
      ctx.beginPath(); ctx.moveTo(-size * 0.9, 0); ctx.lineTo(-size * 1.3, size * 0.15); ctx.lineTo(-size * 0.9, size * 0.25); ctx.fill();
      // head
      ctx.beginPath(); ctx.arc(size * 0.7, -size * 0.1, size * 0.3, 0, 7); ctx.fill();
      // snout + eye
      ctx.fillStyle = dk;
      ctx.beginPath(); ctx.ellipse(size * 0.95, -size * 0.08, size * 0.22, size * 0.12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffd23f";
      ctx.beginPath(); ctx.arc(size * 0.72, -size * 0.22, size * 0.07, 0, 7); ctx.fill();
      ctx.fillStyle = "#101408";
      ctx.beginPath(); ctx.arc(size * 0.72, -size * 0.22, size * 0.035, 0, 7); ctx.fill();
      // legs
      ctx.strokeStyle = dk; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-size * 0.5 + i * size * 0.35, size * 0.3); ctx.lineTo(-size * 0.5 + i * size * 0.35, size * 0.55); ctx.stroke(); }
    } else {
      // quadruped / primate / otter — shaded body
      const bg3 = ctx.createLinearGradient(0, -size * 0.6, 0, size * 0.9);
      bg3.addColorStop(0, col); bg3.addColorStop(1, dk);
      ctx.fillStyle = bg3;
      ctx.beginPath(); ctx.ellipse(0, size * 0.15, size * 0.75, size * 0.5, 0, 0, 7); ctx.fill();
      // belly
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.beginPath(); ctx.ellipse(size * 0.05, size * 0.3, size * 0.5, size * 0.3, 0, 0, Math.PI); ctx.fill();
      // head
      ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.25, size * 0.32, 0, 7); ctx.fill();
      // ears
      ctx.fillStyle = dk;
      ctx.beginPath(); ctx.arc(size * 0.45, -size * 0.55, size * 0.12, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(size * 0.68, -size * 0.55, size * 0.12, 0, 7); ctx.fill();
      // muzzle
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.beginPath(); ctx.ellipse(size * 0.72, -size * 0.15, size * 0.16, size * 0.12, 0, 0, 7); ctx.fill();
      // eyes
      ctx.fillStyle = "#101408";
      ctx.beginPath(); ctx.arc(size * 0.62, -size * 0.32, size * 0.05, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(size * 0.48, -size * 0.32, size * 0.05, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(size * 0.63, -size * 0.33, size * 0.018, 0, 7); ctx.arc(size * 0.49, -size * 0.33, size * 0.018, 0, 7); ctx.fill();
      // legs
      ctx.fillStyle = dk;
      ctx.fillRect(-size * 0.5, size * 0.5, size * 0.18, size * 0.4);
      ctx.fillRect(size * 0.3, size * 0.5, size * 0.18, size * 0.4);
      // trunk for elephant
      if (sp.id === "elephant") {
        ctx.strokeStyle = col; ctx.lineWidth = size * 0.18; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(size * 0.8, -size * 0.1); ctx.quadraticCurveTo(size * 1.1, size * 0.3, size * 0.85, size * 0.55); ctx.stroke();
        ctx.fillStyle = dk;
        ctx.beginPath(); ctx.arc(size * 0.85, size * 0.55, size * 0.09, 0, 7); ctx.fill();
      }
      // zebra stripes
      if (sp.id === "zebra") {
        ctx.strokeStyle = "#3a3a4a"; ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * size * 0.2, -size * 0.1); ctx.lineTo(i * size * 0.2 + size * 0.15, size * 0.5); ctx.stroke(); }
      }
      // panda patches
      if (sp.id === "panda") {
        ctx.fillStyle = "#2a2a2a";
        ctx.beginPath(); ctx.arc(size * 0.62, -size * 0.32, size * 0.09, 0, 7); ctx.arc(size * 0.48, -size * 0.32, size * 0.09, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(size * 0.55, size * 0.35, size * 0.3, size * 0.25, 0, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* body part hotspot layout per shape (fractions of animal box) */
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

  function drawCase(ctx, view, W, H, s) {
    const c = s.case;
    if (!c) { s.screen = "habitat"; return; }
    const def = D.cases.find(x => x.id === c.defId);
    const sp = D.species.find(x => x.id === def.species);
    clinicBg(ctx, W, H);
    // header
    const hg = ctx.createLinearGradient(0, 0, 0, 56);
    hg.addColorStop(0, "#241a0c"); hg.addColorStop(1, "#3a2c18");
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = "rgba(232,201,106,0.5)"; ctx.fillRect(0, 55, W, 1);
    text(ctx, "CASE: " + def.title + " — " + sp.name.toUpperCase(), 16, 28, 18, C.accent, "left", true);
    text(ctx, "POINTS " + s.points + "  (+" + c.casePoints + " this case)", W - 16, 28, 15, C.good, "right", true);
    if (s.msgT > 0 && s.msg) text(ctx, s.msg, W / 2, 80, 14, C.accent);

    // clue count hint under header
    text(ctx, def.clues.length + " clues to find · " + def.tasks.length + " treatments needed",
         W / 2, 78, 12, C.dim);

    // animal stage (left ~60%)
    const ax = W * 0.32, ay = H * 0.48, as = Math.min(W, H) * 0.22;
    drawAnimalBig(ctx, ax, ay, as, sp, c);

    // body part hotspots
    if (c.phase !== "done") {
      for (const pid of Object.keys(PART_POS)) {
        const part = D.parts.find(p => p.id === pid);
        if (!part) continue;
        const [fx, fy] = PART_POS[pid];
        const hx = ax - as * 0.9 + fx * as * 1.8;
        const hy = ay - as * 0.9 + fy * as * 1.8;
        ctx.fillStyle = "rgba(232,201,106,0.9)";
        ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 7); ctx.fill();
        ctx.fillStyle = "#1a1408"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("•", hx, hy + 0.5);
        region(view, "part", pid, hx - 12, hy - 12, 24, 24);
      }
    }

    // right panel: symptoms log / diagnosis / task
    const px = W * 0.58, pw = W * 0.4;
    panel(ctx, px, 100, pw, H - 190, { r: 12 });
    let py = 116;
    text(ctx, c.phase === "examine" ? "EXAMINE THE ANIMAL" : c.phase === "diagnose" ? "CHOOSE DIAGNOSIS" : "TREATMENT",
         px + pw / 2, py, 16, C.accent, "center", true); py += 26;

    if (c.phase === "examine") {
      text(ctx, "Pick a tool below, then click a body part.", px + pw / 2, py, 12, C.dim); py += 22;
      const clues = def.clues.filter(cl => c.cluesFound[cl.text]);
      clues.forEach(cl => {
        const part = D.parts.find(p => p.id === cl.part);
        const tool = D.tools.find(t => t.id === cl.tool);
        wrapText(ctx, tool.name + " on " + part.name + ": " + cl.text, px + 14, py, pw - 28, 14, C.ink); py += 44;
      });
      if (!clues.length) text(ctx, "No findings yet — try the diagnostic tools (stethoscope, test syringe, X-Ray).", px + pw / 2, py + 10, 12, C.dim);
      if (s.msgT > 0 && s.msg) { py += 10; wrapText(ctx, s.msg, px + 14, py, pw - 28, 13, C.accent); }
    } else if (c.phase === "diagnose") {
      text(ctx, "What is wrong with this animal?", px + pw / 2, py, 13, C.ink); py += 24;
      D.diagnoses.forEach((dname, i) => {
        const bw = (pw - 30) / 2, bx = px + 15 + (i % 2) * (bw + 8), by = py + Math.floor(i / 2) * 40;
        button(ctx, view, "diagnosis", dname, bx, by, bw, 32, dname, { size: 12 });
      });
      py += Math.ceil(D.diagnoses.length / 2) * 40 + 8;
      if (s.msgT > 0 && s.msg) wrapText(ctx, s.msg, px + 14, py, pw - 28, 13, C.bad);
    } else {
      const task = def.tasks[c.taskIdx];
      if (task) {
        const tool = D.tools.find(t => t.id === task.tool);
        const part = D.parts.find(p => p.id === task.part);
        text(ctx, "TASK " + (c.taskIdx + 1) + "/" + def.tasks.length, px + pw / 2, py, 13, C.dim); py += 20;
        text(ctx, "Use the " + tool.name, px + pw / 2, py, 18, C.ink, "center", true); py += 26;
        text(ctx, "on the " + part.name, px + pw / 2, py, 18, C.accent, "center", true); py += 34;
        text(ctx, "Pick the tool, click the body part,", px + pw / 2, py, 12, C.dim); py += 16;
        text(ctx, "then hit SPACE in the green zone.", px + pw / 2, py, 12, C.dim); py += 24;
        // fails + time
        text(ctx, "Failed attempts: " + c.failedAttempts + "/" + D.rules.maxFailedTreatments, px + pw / 2, py, 14,
             c.failedAttempts >= 3 ? C.bad : C.dim); py += 22;
        text(ctx, "Time left: " + Math.max(0, Math.ceil(c.timeLeft)) + "s", px + pw / 2, py, 13, C.dim);
      } else {
        text(ctx, "All tasks complete!", px + pw / 2, py + 20, 20, C.good, "center", true);
      }
      if (s.msgT > 0 && s.msg) { py += 16; wrapText(ctx, s.msg, px + 14, py, pw - 28, 13, c.failedAttempts >= 3 ? C.bad : C.accent); }
    }

    // precision bar overlay when pendingBar
    if (c.pendingBar) {
      const bw = W * 0.5, bx = W / 2 - bw / 2, by = H - 120;
      ctx.fillStyle = "rgba(0,0,0,0.8)";
      roundRect(ctx, bx - 8, by - 8, bw + 16, 38, 10); ctx.fill();
      ctx.strokeStyle = "rgba(232,201,106,0.5)"; ctx.lineWidth = 1; ctx.stroke();
      const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      pg.addColorStop(0, "#2a3a4a"); pg.addColorStop(0.42, "#2e5a34"); pg.addColorStop(0.6, "#3f7a48"); pg.addColorStop(1, "#2a3a4a");
      roundRect(ctx, bx, by, bw, 22, 6); ctx.fillStyle = pg; ctx.fill();
      // green zone
      ctx.fillStyle = "rgba(126,224,138,0.85)";
      ctx.fillRect(bx + bw * 0.36, by - 4, bw * 0.28, 30);
      // sweeping hint ticks
      ctx.fillStyle = "#ff6a55";
      roundRect(ctx, bx + bw * c.pendingBar.marker - 4, by - 6, 8, 34, 3); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1;
      roundRect(ctx, bx + bw * c.pendingBar.marker - 4, by - 6, 8, 34, 3); ctx.stroke();
      const pu = 0.6 + 0.4 * Math.sin(performance.now() / 150);
      ctx.globalAlpha = pu;
      text(ctx, "SPACE in the green!", W / 2, by - 22, 15, "#ffe9a0", "center", true);
      ctx.globalAlpha = 1;
    }

    // tool belt (bottom)
    const ty = H - 84, tw = Math.min(86, (W - 40) / D.tools.length - 6);
    const totalW = D.tools.length * (tw + 6);
    let tx = W / 2 - totalW / 2;
    D.tools.forEach(tool => {
      const sel = s._tool === tool.id;
      button(ctx, view, "tool", tool.id, tx, ty, tw, 70, tool.icon + "\n" + tool.name.split(" ")[0],
             { selected: sel, size: 11, disabled: c.phase === "diagnose" });
      tx += tw + 6;
    });
    // case controls
    button(ctx, view, "exitCase", "exit", W - 110, H - 84, 96, 34, "EXIT", { size: 12 });
    text(ctx, "Tool: " + (D.tools.find(t => t.id === s._tool) || { name: "—" }).name, 16, H - 50, 13, C.dim, "left");
  }

  function wrapText(ctx, str, x, y, maxW, lh, color) {
    ctx.fillStyle = color || C.ink;
    ctx.font = "13px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    const words = str.split(" ");
    let line = "", yy = y;
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy); yy += lh; line = w;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
  }

  function drawAnimalBig(ctx, x, y, s, sp, c) {
    // exam table backdrop — clinic exam room
    const eg = ctx.createLinearGradient(x - s * 1.2, y - s * 1.1, x + s * 1.2, y + s * 1.1);
    eg.addColorStop(0, "#4a4436"); eg.addColorStop(1, "#2e2a20");
    ctx.fillStyle = eg;
    roundRect(ctx, x - s * 1.2, y - s * 1.1, s * 2.4, s * 2.2, 18); ctx.fill();
    ctx.strokeStyle = "rgba(232,201,106,0.35)"; ctx.lineWidth = 2; ctx.stroke();
    // floor line
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(x - s * 1.2, y + s * 0.75, s * 2.4, s * 0.35);
    // scale ticks on frame
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * s * 0.4, y - s * 1.05); ctx.lineTo(x + i * s * 0.4, y - s * 0.9); ctx.stroke();
    }
    const def = D.cases.find(d => d.id === c.defId);
    const task = def && def.tasks[c.taskIdx];
    ctx.save(); ctx.translate(x, y);
    // sick aura during examine
    if (c.phase === "examine") {
      const pu = 0.5 + 0.5 * Math.sin(performance.now() / 300);
      const ag = ctx.createRadialGradient(0, 0, s * 0.3, 0, 0, s * 1.3);
      ag.addColorStop(0, `rgba(255,106,85,${0.05 + 0.06 * pu})`); ag.addColorStop(1, "rgba(255,106,85,0)");
      ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, 0, s * 1.3, 0, 7); ctx.fill();
    }
    drawAnimalIcon(ctx, 0, 0, s * 0.8, sp, false);
    // highlight afflicted part during treat
    if (task && PART_POS[task.part]) {
      const [fx, fy] = PART_POS[task.part];
      const hx = -s * 0.72 + fx * s * 1.44, hy = -s * 0.72 + fy * s * 1.44;
      const pu = 0.6 + 0.4 * Math.sin(performance.now() / 200);
      ctx.strokeStyle = `rgba(126,224,138,${pu})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hx, hy, 16 + pu * 4, 0, 7); ctx.stroke();
      ctx.fillStyle = `rgba(126,224,138,${0.9 * pu})`;
      ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 7); ctx.fill();
    }
    ctx.restore();
    // sick indicator badge
    if (sp && !task) {
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.beginPath(); ctx.arc(x + s * 1.05, y - s * 0.95, 20, 0, 7); ctx.fill();
      ctx.font = "22px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("🦠", x + s * 1.05, y - s * 0.93);
    }
  }

  function drawFeed(ctx, view, W, H, s) {
    clinicBg(ctx, W, H);
    text(ctx, "FEEDING TIME", W / 2, 50, 34, C.accent, "center", true);
    text(ctx, animal_name(s) + " is hungry!", W / 2, 90, 20, C.ink);
    const animal = s.animals.find(a => a.species === (s.feed && s.feed.species));
    const sp = animal && D.species.find(x => x.id === animal.species);
    // animal on grass patch
    ctx.fillStyle = "#2c4220";
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.62, W * 0.22, H * 0.1, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(126,224,138,0.3)"; ctx.lineWidth = 2; ctx.stroke();
    if (sp) drawAnimalBig(ctx, W / 2, H * 0.45, Math.min(W, H) * 0.18, sp, { defId: "", tasks: [] });
    if (s.feed && s.feed.phase === "choose") {
      text(ctx, "What should you offer?", W / 2, H * 0.72, 18, C.ink);
      D.foods.forEach((fd, i) => {
        const bw = 120, gap = 14;
        const total = D.foods.length * bw + (D.foods.length - 1) * gap;
        const bx = W / 2 - total / 2 + i * (bw + gap);
        button(ctx, view, "food", fd.id, bx, H * 0.78, bw, 50, fd.name, { size: 16 });
      });
    } else if (s.feed && s.feed.phase === "throw") {
      text(ctx, "TIME THE THROW — SPACE when the marker is centered!", W / 2, H * 0.72, 16, C.ink);
      const bw = W * 0.5, bx = W / 2 - bw / 2, by = H * 0.8;
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      roundRect(ctx, bx - 8, by - 8, bw + 16, 38, 10); ctx.fill();
      const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      pg.addColorStop(0, "#2a3a4a"); pg.addColorStop(0.42, "#2e5a34"); pg.addColorStop(0.6, "#3f7a48"); pg.addColorStop(1, "#2a3a4a");
      roundRect(ctx, bx, by, bw, 22, 6); ctx.fillStyle = pg; ctx.fill();
      ctx.fillStyle = "rgba(126,224,138,0.85)";
      ctx.fillRect(bx + bw * 0.36, by - 4, bw * 0.28, 30);
      ctx.fillStyle = "#ff6a55";
      roundRect(ctx, bx + bw * s.feed.marker - 4, by - 6, 8, 34, 3); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1;
      roundRect(ctx, bx + bw * s.feed.marker - 4, by - 6, 8, 34, 3); ctx.stroke();
    }
    if (s.feed && s.feed.result) {
      const msgs = { caught: "Caught! +50 points", dropped: "Dropped...", refused: "Refused!" };
      const cols = { caught: C.good, dropped: C.dim, refused: C.bad };
      text(ctx, msgs[s.feed.result] || "", W / 2, H * 0.6, 24, cols[s.feed.result] || C.ink, "center", true);
    }
  }

  function animal_name(s) {
    const a = s.animals && s.animals.find(x => x.species === (s.feed && s.feed.species));
    return a ? a.name : "The animal";
  }

  function drawGameOver(ctx, view, W, H, s) {
    ctx.fillStyle = "rgba(5,8,4,0.85)"; ctx.fillRect(0, 0, W, H);
    text(ctx, "GAME OVER", W / 2, H * 0.3, 54, C.bad, "center", true);
    text(ctx, s.deadCount + " animals lost — the zoo closes its doors.", W / 2, H * 0.42, 20, C.ink);
    text(ctx, "Final score: " + s.points, W / 2, H * 0.52, 26, C.accent, "center", true);
    text(ctx, "Days worked: " + s.day + "   Cases completed: " + s.casesDone, W / 2, H * 0.6, 18, C.dim);
    button(ctx, view, "restart", "again", W / 2 - 110, H * 0.72, 220, 54, "NEW SHIFT", { size: 20, bold: true });
  }

  function render(ctx, view, s, screen) {
    view.regions = [];
    const W = view.w(), H = view.h();
    if (screen === "title") { drawTitle(ctx, view, W, H); return; }
    if (screen === "menu") { drawMenu(ctx, view, W, H, s); return; }
    if (screen === "habitat") { drawHabitat(ctx, view, W, H, s); return; }
    if (screen === "case") { drawCase(ctx, view, W, H, s); return; }
    if (screen === "feed") { drawFeed(ctx, view, W, H, s); return; }
    if (screen === "gameover" || (s && s.status === "gameover")) { drawGameOver(ctx, view, W, H, s); return; }
    drawHabitat(ctx, view, W, H, s || { animals: [], day: 1, points: 0, deadCount: 0, msg: "", msgT: 0 });
  }

  root.GF_RENDER = { init, render };
})(typeof window !== "undefined" ? window : globalThis);
