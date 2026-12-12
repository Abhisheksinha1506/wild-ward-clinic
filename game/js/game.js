(function () {
  "use strict";
  const view = GF_RENDER.init(document.getElementById("cv"));
  const ctx = view.ctx;
  const cv = document.getElementById("cv");

  let screen = "title";
  let state = null;
  let menuSel = { vet: "hana", diff: "easy" };
  let pendingSwing = false;

  function hit(x, y) {
    for (const r of view.regions) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
    }
    return null;
  }

  cv.addEventListener("click", e => {
    const rect = cv.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const r = hit(x, y);
    handleRegion(r);
  });

  cv.addEventListener("mousemove", e => {
    const rect = cv.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    cv.style.cursor = hit(x, y) ? "pointer" : "default";
  });

  document.addEventListener("keydown", e => {
    if (e.repeat) return;
    if (e.key === " ") { e.preventDefault(); pendingSwing = true; }
    if (screen === "title" && (e.key === " " || e.key === "Enter")) { screen = "menu"; }
    else if (screen === "menu") {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const vets = GF_DATA.vets, diffs = GF_DATA.difficulties;
        const vi = vets.findIndex(v => v.id === menuSel.vet);
        const di = diffs.findIndex(d => d.id === menuSel.diff);
        if (e.key === "ArrowLeft") { menuSel.vet = vets[(vi + vets.length - 1) % vets.length].id; menuSel.diff = diffs[(di + diffs.length - 1) % diffs.length].id; }
        else { menuSel.vet = vets[(vi + 1) % vets.length].id; menuSel.diff = diffs[(di + 1) % diffs.length].id; }
      }
      if (e.key === " ") startGame();
    } else if (state && state.status === "gameover") {
      if (e.key === " " || e.key === "r" || e.key === "R") { state = GF_SIM.newGame(menuSel.vet, menuSel.diff); screen = "habitat"; }
    }
  });

  function startGame() {
    state = GF_SIM.newGame(menuSel.vet, menuSel.diff);
    state._vetSel = menuSel.vet; state._diffSel = menuSel.diff;
    screen = "habitat";
  }

  function handleRegion(r) {
    if (!r) {
      // clicking empty space during case = deselect tool/part
      if (screen === "case" && state) { state._part = null; }
      return;
    }
    if (screen === "title" && r.type === "start") { screen = "menu"; return; }
    if (screen === "menu") {
      if (r.type === "vet") menuSel.vet = r.id;
      if (r.type === "diff") menuSel.diff = r.id;
      if (r.type === "startGame") startGame();
      return;
    }
    if (state && state.status === "gameover") {
      if (r.type === "restart") { state = GF_SIM.newGame(menuSel.vet, menuSel.diff); screen = "habitat"; }
      return;
    }
    if (screen === "habitat") {
      if (r.type === "animal") {
        const animal = state.animals.find(a => a.species === r.id);
        if (animal.status === "sick") { GF_SIM.startCase(state, r.id); screen = "case"; }
        else if (animal.status === "hungry") { GF_SIM.startFeed(state, r.id); screen = "feed"; }
      }
      return;
    }
    if (screen === "feed") {
      if (r.type === "food" && state.feed) {
        state.feed.food = r.id;
        state.feed.phase = "throw"; state.feed.barT = 0;
      }
      return;
    }
    if (screen === "case" && state.case) {
      if (r.type === "tool") { state._tool = r.id; }
      else if (r.type === "part") {
        const c = state.case;
        if (c.phase === "examine" || c.phase === "treat") {
          if (!state._tool) { GF_SIM.say(state, "Pick a tool first (bottom row).", 2); return; }
          GF_SIM.caseUseTool(state, state._tool, r.id);
          if (state.case && state.case.phase === "done") screen = "habitat";
          else if (state.case && state.status !== "playing") screen = "gameover";
          else if (!state.case) screen = "habitat";
        }
      } else if (r.type === "diagnosis") {
        GF_SIM.caseDiagnose(state, r.id);
        if (!state.case) screen = "habitat";
        else if (state.case.phase === "done") screen = "habitat";
        else if (state.status === "gameover") screen = "gameover";
      } else if (r.type === "exitCase") {
        // abandon case: animal survives but untreated -> back to habitat, small penalty
        if (state.case) {
          const animal = state.animals.find(a => a.species === state.case.species);
          if (animal) animal.status = "idle";
          state.points = Math.max(0, state.points - 25);
          state.case = null; screen = "habitat";
        }
      }
      return;
    }
  }

  // feed food selection needs a state._food pending — handled directly above.

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = { swing: pendingSwing };
    pendingSwing = false;
    if (state) {
      GF_SIM.step(state, input, dt);
      if (state.status === "gameover") screen = "gameover";
      // screen sync after sim-driven transitions
      if (screen === "case" && !state.case) screen = "habitat";
      if (screen === "feed" && !state.feed) screen = "habitat";
    }
    const renderState = state || { _vetSel: menuSel.vet, _diffSel: menuSel.diff };
    if (state) { state._vetSel = menuSel.vet; state._diffSel = menuSel.diff; }
    GF_RENDER.render(ctx, view, renderState, screen);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
