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

  function button(ctx, view, type, id, x, y, w, h, label, opts) {
    opts = opts || {};
    const sel = opts.selected;
    ctx.fillStyle = sel ? C.accent : (opts.disabled ? "#1c2a18" : C.panel);
    ctx.strokeStyle = sel ? "#fff" : C.dim;
    ctx.lineWidth = sel ? 3 : 1;
    roundRect(ctx, x, y, w, h, 8); ctx.fill(); ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 14,
         opts.disabled ? C.dim : (sel ? "#1a1408" : C.ink), "center", opts.bold);
    if (!opts.disabled) region(view, type, id, x, y, w, h);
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

  /* ---------- SCREENS ---------- */

  function drawTitle(ctx, view, W, H) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    // simple zoo skyline
    ctx.fillStyle = "#2a3d24";
    for (let i = 0; i < 6; i++) {
      const bw = 60 + (i % 3) * 30;
      ctx.fillRect(i * (W / 6) + 10, H * 0.55 - bw * 0.4, bw, bw * 0.4 + H * 0.45);
      ctx.beginPath(); ctx.moveTo(i * (W / 6) + 5, H * 0.55 - bw * 0.4);
      ctx.lineTo(i * (W / 6) + 10 + bw / 2, H * 0.55 - bw * 0.4 - 26);
      ctx.lineTo(i * (W / 6) + 15 + bw, H * 0.55 - bw * 0.4); ctx.fill();
    }
    text(ctx, "WILD WARD CLINIC", W / 2, H * 0.2, 56, C.accent, "center", true);
    text(ctx, "Zoo animal hospital", W / 2, H * 0.28, 24, C.ink);
    text(ctx, "Every animal needs a good doctor", W / 2, H * 0.35, 16, C.dim);
    text(ctx, "Examine. Diagnose. Treat. Save the animals.", W / 2, H * 0.42, 16, C.good);
    button(ctx, view, "start", "go", W / 2 - 110, H * 0.55, 220, 54, "START SHIFT", { size: 22, bold: true });
    text(ctx, "SPACE / click to begin", W / 2, H * 0.85, 15, C.dim);
  }

  function drawMenu(ctx, view, W, H, s) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    text(ctx, "CHOOSE YOUR VET", W / 2, H * 0.16, 34, C.accent, "center", true);
    D.vets.forEach((v, i) => {
      const x = W / 2 - 200 + i * 140;
      button(ctx, view, "vet", v.id, x, H * 0.3, 120, 90, v.name, { selected: s._vetSel === v.id, size: 22, bold: true });
    });
    text(ctx, "DIFFICULTY", W / 2, H * 0.52, 26, C.ink, "center", true);
    D.difficulties.forEach((d, i) => {
      const x = W / 2 - 160 + i * 170;
      button(ctx, view, "diff", d.id, x, H * 0.58, 150, 60, d.name + (d.hintBonus ? " (+hints)" : ""),
             { selected: s._diffSel === d.id, size: 16 });
    });
    button(ctx, view, "startGame", "go", W / 2 - 110, H * 0.78, 220, 54, "BEGIN", { size: 22, bold: true });
    text(ctx, "←/→ or click to choose · SPACE to begin", W / 2, H * 0.9, 14, C.dim);
  }

  const STATUS_ICON = { idle: "·", sick: "🦠", treated: "✔", dead: "✝", hungry: "🍖" };

  function drawHabitat(ctx, view, W, H, s) {
    // backdrop per current habitat grouping: show all animals grouped by habitat
    ctx.fillStyle = "#243620"; ctx.fillRect(0, 0, W, H);
    // header
    ctx.fillStyle = "#1a2818"; ctx.fillRect(0, 0, W, 64);
    text(ctx, "WILD WARD CLINIC — DAY " + s.day, 20, 32, 22, C.accent, "left", true);
    text(ctx, "POINTS " + s.points, W / 2, 32, 20, C.good, "center", true);
    text(ctx, "LOST " + s.deadCount + "/" + D.rules.maxLostAnimals, W - 20, 32, 18, s.deadCount >= 5 ? C.bad : C.ink, "right", true);
    if (s.msgT > 0 && s.msg) text(ctx, s.msg, W / 2, 52, 14, C.accent);

    // group animals by habitat, render sections
    let y = 84;
    for (const hab of D.habitats) {
      const members = s.animals.filter(a => a.habitat === hab.id);
      if (!members.length) continue;
      text(ctx, hab.name, 20, y + 10, 15, C.dim, "left", true);
      y += 24;
      const cols = 5, cw = (W - 40) / cols, ch = 92;
      members.forEach((a, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const x = 20 + col * cw, yy = y + row * (ch + 10);
        const clickable = a.status === "sick" || a.status === "hungry";
        ctx.fillStyle = a.status === "dead" ? "#1c1c1c" : a.status === "sick" ? "#3d2f18" : a.status === "hungry" ? "#2a3d18" : C.panel;
        ctx.strokeStyle = clickable ? C.accent : "#3a4a34";
        ctx.lineWidth = clickable ? 2.5 : 1;
        roundRect(ctx, x, yy, cw - 10, ch, 8); ctx.fill(); ctx.stroke();
        // animal glyph
        const sp = D.species.find(x => x.id === a.species);
        drawAnimalIcon(ctx, x + (cw - 10) / 2, yy + 34, 30, sp);
        text(ctx, a.name.toUpperCase(), x + (cw - 10) / 2, yy + 62, 11, C.ink);
        text(ctx, (STATUS_ICON[a.status] || "") + " " + a.status.toUpperCase(), x + (cw - 10) / 2, yy + 80, 10,
             a.status === "sick" ? C.bad : a.status === "dead" ? "#666" : a.status === "hungry" ? "#e8c96a" : C.dim);
        if (clickable) region(view, "animal", a.species, x, yy, cw - 10, ch);
      });
      y += Math.ceil(members.length / cols) * (ch + 10) + 14;
    }
    text(ctx, "Click a 🦠 sick animal to start a case · 🍖 hungry animal to feed", W / 2, H - 14, 13, C.dim);
  }

  function drawAnimalIcon(ctx, x, y, size, sp) {
    if (!sp) return;
    ctx.save(); ctx.translate(x, y);
    const col = sp.color;
    if (sp.shape === "bird") {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, size * 0.7, size * 0.55, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.3, size * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "#e8a02a"; ctx.beginPath(); ctx.moveTo(size * 0.8, -size * 0.3); ctx.lineTo(size * 1.05, -size * 0.22); ctx.lineTo(size * 0.8, -size * 0.15); ctx.fill();
    } else if (sp.shape === "tortoise") {
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, size * 0.8, size * 0.55, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#5a7a4a"; ctx.beginPath(); ctx.arc(size * 0.75, -size * 0.15, size * 0.3, 0, 7); ctx.fill();
    } else if (sp.shape === "croc" || sp.shape === "lizard") {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(-size * 0.1, 0, size * 0.9, size * 0.35, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(size * 0.7, -size * 0.1, size * 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-size*0.5+i*size*0.35, size*0.3); ctx.lineTo(-size*0.5+i*size*0.35, size*0.55); ctx.stroke(); }
    } else {
      // quadruped / primate / otter
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, size * 0.15, size * 0.75, size * 0.5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.25, size * 0.32, 0, 7); ctx.fill();
      // ears
      ctx.beginPath(); ctx.arc(size * 0.45, -size * 0.55, size * 0.12, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(size * 0.68, -size * 0.55, size * 0.12, 0, 7); ctx.fill();
      // legs
      ctx.fillRect(-size * 0.5, size * 0.5, size * 0.18, size * 0.4);
      ctx.fillRect(size * 0.3, size * 0.5, size * 0.18, size * 0.4);
      // trunk for elephant
      if (sp.id === "elephant") {
        ctx.strokeStyle = col; ctx.lineWidth = size * 0.18;
        ctx.beginPath(); ctx.moveTo(size * 0.8, -size * 0.1); ctx.quadraticCurveTo(size * 1.1, size * 0.3, size * 0.85, size * 0.55); ctx.stroke();
      }
      // zebra stripes
      if (sp.id === "zebra") {
        ctx.strokeStyle = "#3a3a4a"; ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * size * 0.2, -size * 0.1); ctx.lineTo(i * size * 0.2 + size * 0.15, size * 0.5); ctx.stroke(); }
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
    ctx.fillStyle = "#2a2018"; ctx.fillRect(0, 0, W, H);
    // header
    ctx.fillStyle = "#1a1408"; ctx.fillRect(0, 0, W, 56);
    text(ctx, "CASE: " + def.title + " — " + sp.name.toUpperCase(), 16, 28, 18, C.accent, "left", true);
    text(ctx, "POINTS " + s.points + "  (+" + c.casePoints + " this case)", W - 16, 28, 15, C.good, "right");
    // phase tabs
    const phases = ["EXAMINE", "DIAGNOSE", "TREAT"];
    const phaseIdx = c.phase === "examine" ? 0 : c.phase === "diagnose" ? 1 : 2;
    phases.forEach((p, i) => {
      const x = W / 2 - 210 + i * 140;
      ctx.fillStyle = i === phaseIdx ? C.accent : C.panel;
      roundRect(ctx, x, 64, 130, 26, 6); ctx.fill();
      text(ctx, p, x + 65, 77, 12, i === phaseIdx ? "#1a1408" : C.dim, "center", true);
    });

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
        const found = c.cluesFound && Object.values(c.cluesFound).some(t => t);
        ctx.fillStyle = "#e8c96a99";
        ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 7); ctx.fill();
        ctx.fillStyle = "#1a1408"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("•", hx, hy + 0.5);
        region(view, "part", pid, hx - 12, hy - 12, 24, 24);
      }
    }

    // right panel: symptoms log / diagnosis / task
    const px = W * 0.58, pw = W * 0.4;
    ctx.fillStyle = C.panel; roundRect(ctx, px, 100, pw, H - 190, 10); ctx.fill();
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
      ctx.fillStyle = "#000000cc"; ctx.fillRect(bx - 6, by - 6, bw + 12, 34);
      ctx.fillStyle = "#3a2a4a"; ctx.fillRect(bx, by, bw, 22);
      ctx.fillStyle = "#7ee08a55"; ctx.fillRect(bx + bw * 0.36, by - 4, bw * 0.28, 30);
      ctx.fillStyle = "#ff6a55"; ctx.fillRect(bx + bw * c.pendingBar.marker - 4, by - 6, 8, 34);
      text(ctx, "SPACE in the green!", W / 2, by - 22, 15, "#ffe9a0", "center", true);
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
    text(ctx, "Tool: " + (D.tools.find(t=>t.id===s._tool) || {name:"—"}).name, 16, H - 50, 13, C.dim, "left");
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
    // clinic backdrop
    ctx.fillStyle = "#3a3226"; roundRect(ctx, x - s * 1.2, y - s * 1.1, s * 2.4, s * 2.2, 16); ctx.fill();
    ctx.strokeStyle = "#5a4a34"; ctx.lineWidth = 3; ctx.stroke();
    // highlight afflicted part during treat
    const def = D.cases.find(d => d.id === c.defId);
    const task = def && def.tasks[c.taskIdx];
    ctx.save(); ctx.translate(x, y);
    drawAnimalIcon(ctx, 0, 0, s * 0.8, sp);
    ctx.restore();
    // sick indicator
    text(ctx, "🦠", x + s * 1.05, y - s * 0.9, 26);
  }

  function drawFeed(ctx, view, W, H, s) {
    const f = s.feed;
    const animal = s.animals.find(a => a.species === f.species);
    const sp = D.species.find(x => x.id === f.species);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    text(ctx, "FEEDING TIME", W / 2, 50, 34, C.accent, "center", true);
    text(ctx, animal.name + " is hungry!", W / 2, 90, 20, C.ink);
    // animal
    drawAnimalBig(ctx, W / 2, H * 0.45, Math.min(W, H) * 0.18, sp, { defId: "", tasks: [] });
    if (f.phase === "choose") {
      text(ctx, "What should you offer?", W / 2, H * 0.72, 18, C.ink);
      D.foods.forEach((fd, i) => {
        const bw = 120, gap = 14;
        const total = D.foods.length * bw + (D.foods.length - 1) * gap;
        const bx = W / 2 - total / 2 + i * (bw + gap);
        button(ctx, view, "food", fd.id, bx, H * 0.78, bw, 50, fd.name, { size: 16 });
      });
    } else if (f.phase === "throw") {
      text(ctx, "TIME THE THROW — SPACE when the marker is centered!", W / 2, H * 0.72, 16, C.ink);
      const bw = W * 0.5, bx = W / 2 - bw / 2, by = H * 0.8;
      ctx.fillStyle = "#00000088"; ctx.fillRect(bx - 6, by - 6, bw + 12, 34);
      ctx.fillStyle = "#3a2a4a"; ctx.fillRect(bx, by, bw, 22);
      ctx.fillStyle = "#7ee08a55"; ctx.fillRect(bx + bw * 0.36, by - 4, bw * 0.28, 30);
      ctx.fillStyle = "#ff6a55"; ctx.fillRect(bx + bw * f.marker - 4, by - 6, 8, 34);
    }
    if (f.result) {
      const msgs = { caught: "Caught! +50 points", dropped: "Dropped...", refused: "Refused!" };
      text(ctx, msgs[f.result] || "", W / 2, H * 0.6, 24, f.result === "caught" ? C.good : C.bad, "center", true);
    }
  }

  function drawGameOver(ctx, view, W, H, s) {
    ctx.fillStyle = "#000000dd"; ctx.fillRect(0, 0, W, H);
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
