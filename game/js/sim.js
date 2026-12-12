/*
   Studios source: examine -> diagnose -> ordered treatment tasks,
   scoring +100/-10/-30/-50, 4 failed treatments = death,
   8 dead animals = game over. No DOM. */
(function (root) {
  "use strict";
  const D = root.GF_DATA;
  const R = D.rules;

  const DIETS = {
    bear: "meat", polarbear: "meat", lion: "meat", tiger: "meat",
    panda: "grain", elephant: "hay", zebra: "hay", monkey: "grain",
    orangutan: "grain", crocodile: "meat", komodo: "meat",
    tortoise: "hay", eagle: "fish", penguin: "fish", seaotter: "fish"
  };

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function createGame(vetId, diffId) {
    const queue = shuffle(D.cases.map(c => c.id));
    return {
      status: "playing",
      screen: "habitat",
      vet: vetId || "hana",
      diff: diffId || "easy",
      points: 0, day: 1, casesDone: 0, deadCount: 0,
      queue,
      animals: D.species.map(sp => ({
        species: sp.id, name: sp.name, habitat: sp.habitat,
        status: "idle",          // idle|sick|treated|dead|hungry
        sickCase: null, happy: 0
      })),
      case: null,
      feed: null,
      log: [], msg: "", msgT: 0,
      time: 0
    };
  }

  function newGame(vetId, diffId) {
    const g = createGame(vetId, diffId);
    markSick(g, 4);
    g.msg = "Welcome, Doctor " + (g.vet || "").toUpperCase() + "! Sick animals are marked — click one to start a case.";
    g.msgT = 5;
    return g;
  }

  function say(s, m, t) { s.msg = m; s.msgT = t || 2.2; s.log.unshift(m); s.log = s.log.slice(0, 8); }

  function currentCaseDef(s) { return D.cases.find(c => c.id === s.case.defId); }

  function startCase(s, speciesId) {
    const animal = s.animals.find(a => a.species === speciesId);
    if (!animal || animal.status !== "sick") return false;
    // pick next case for this species from queue (fallback: first matching)
    let idx = s.queue.findIndex(id => {
      const c = D.cases.find(x => x.id === id);
      return c && c.species === speciesId;
    });
    let defId;
    if (idx >= 0) { defId = s.queue.splice(idx, 1)[0]; }
    else {
      const c = D.cases.find(x => x.species === speciesId);
      defId = c ? c.id : s.queue.shift();
    }
    if (s.queue.length === 0) s.queue = shuffle(D.cases.map(c => c.id));
    const def = D.cases.find(c => c.id === defId);
    s.case = {
      defId, species: def.species,
      phase: "examine",        // examine|treat|diagnose|done
      cluesFound: {},
      taskIdx: 0,
      failedAttempts: 0,
      casePoints: 0,
      pendingBar: null,         // {t, dur, needTool, needPart, kind}
      diagnosed: null,
      timeLeft: def.tasks.length * R.timePerTask * D.difficulties.find(d=>d.id===s.diff).timeMul
    };
    animal.status = "sick";
    s.screen = "case";
    say(s, "A sick " + D.species.find(x=>x.id===def.species).name + " needs your help.", 3);
    return true;
  }

  function endCase(s, survived) {
    const animal = s.animals.find(a => a.species === s.case.species);
    s.casesDone++;
    if (!survived) {
      animal.status = "dead"; s.deadCount++;
      say(s, R ? D.feedback.animalDied : "", 3);
      if (s.deadCount >= R.maxLostAnimals) { s.status = "gameover"; s.screen = "gameover"; }
    } else {
      animal.status = "treated"; animal.happy = 3;
      s.points += s.case.casePoints;
      say(s, D.feedback.caseComplete + "  Case score: " + s.case.casePoints, 3);
      // next day every 7 cases
      if (s.casesDone % 7 === 0) { s.day++; say(s, "Day " + s.day + " — the animals need feeding!", 3); markHungry(s); markSick(s, 3); }
    }
    s.case = null;
    if (s.status === "playing") s.screen = "habitat";
  }

  function markSick(s, n) {
    const hasCase = new Set(D.cases.map(c => c.species));
    const candidates = s.animals.filter(a => a.status !== "dead" && a.status !== "sick" && hasCase.has(a.species));
    shuffle(candidates).slice(0, n).forEach(a => { a.status = "sick"; });
  }

  function markHungry(s) {
    // mark 2-3 random non-dead animals hungry
    const candidates = s.animals.filter(a => a.status !== "dead" && a.status !== "sick");
    shuffle(candidates).slice(0, 2 + (s.day % 2)).forEach(a => { a.status = "hungry"; });
  }

  function startFeed(s, speciesId) {
    const animal = s.animals.find(a => a.species === speciesId);
    if (!animal || animal.status !== "hungry") return false;
    s.feed = { species: speciesId, food: null, phase: "choose", barT: 0, barDur: 1.4, result: null };
    s.screen = "feed";
    return true;
  }

  function feedStep(s, input, dt) {
    const f = s.feed;
    if (!f) return;
    if (f.result) {
      f.resultT -= dt;
      if (f.resultT <= 0) {
        const animal = s.animals.find(a => a.species === f.species);
        if (f.result === "caught") { s.points += 50; animal.status = "idle"; animal.happy = 3; say(s, "Yum! The " + animal.name + " enjoyed its " + foodName(f.food) + ". +50", 2.5); }
        else if (f.result === "dropped") { say(s, "The " + animal.name + " missed the food — try again!", 2.5); }
        else { say(s, "The " + animal.name + " does not want to eat that.", 2.5); }
        s.feed = null; s.screen = "habitat";
      }
      return;
    }
    if (f.phase === "throw") {
      f.barT += dt;
      const frac = (f.barT / f.barDur) % 1;
      f.marker = frac < 0.5 ? frac * 2 : 2 - frac * 2;
      if (input.swing) {
        const d = Math.abs(f.marker - 0.5);
        const good = DIETS[f.species] === f.food;
        if (good && d <= R.precisionWindow) { f.result = "caught"; }
        else if (good) { f.result = "dropped"; }
        else { f.result = "refused"; }
        f.resultT = 1.6;
      }
    }
  }

  function foodName(id) { const f = D.foods.find(x => x.id === id); return f ? f.name : id; }

  /* ---------- CASE ACTIONS ---------- */

  function caseUseTool(s, toolId, partId) {
    const c = s.case;
    if (!c || c.phase === "done" || c.pendingBar) return { ok: false, msg: "Busy — finish the current action." };
    const tool = D.tools.find(t => t.id === toolId);
    const part = D.parts.find(p => p.id === partId);
    if (!tool || !part) return { ok: false };
    const def = currentCaseDef(s);

    if (c.phase === "examine") {
      const clue = def.clues.find(x => x.tool === toolId && x.part === partId);
      if (clue && !c.cluesFound[clue.text]) {
        c.cluesFound[clue.text] = true;
        c.casePoints += 25;
        say(s, clue.text + " (+25)", 3);
        // enough clues -> move to diagnose? require >=2 or all
        const found = Object.keys(c.cluesFound).length;
        if (found >= Math.min(2, def.clues.length)) {
          c.phase = "diagnose";
          say(s, "You have enough evidence — choose the diagnosis!", 3);
        }
        return { ok: true, clue: true };
      }
      // diagnostic tool on wrong spot
      if (tool.kind === "diagnose") {
        c.casePoints = Math.max(0, c.casePoints + R.incorrectSmall);
        return { ok: false, msg: D.feedback.noNeed + " (-10)" };
      }
      return { ok: false, msg: D.feedback.wrongPart };
    }

    if (c.phase === "treat") {
      const task = def.tasks[c.taskIdx];
      if (!task) { c.phase = "done"; endCase(s, true); return { ok: true }; }
      const partRight = partId === task.part;
      const toolRight = toolId === task.tool;
      if (partRight && toolRight) {
        // start precision bar
        c.pendingBar = { t: 0, dur: 1.3, needTool: toolId, needPart: partId, task };
        return { ok: true, needPrecision: true };
      }
      // wrong — tiered penalty
      let pen;
      if (partRight || toolRight) pen = R.incorrectMedium; else pen = R.incorrectSmall;
      c.casePoints = Math.max(0, c.casePoints + pen);
      c.failedAttempts++;
      say(s, (partRight || toolRight ? "Close, but wrong tool/area." : D.feedback.wrongPart) + " (" + pen + ")", 2.5);
      if (c.failedAttempts >= R.maxFailedTreatments) {
        say(s, D.feedback.animalDied, 3);
        endCase(s, false);
      }
      return { ok: false, penalty: pen };
    }

    if (c.phase === "diagnose") {
      return { ok: false, msg: "Choose a diagnosis from the panel." };
    }
    return { ok: false };
  }

  function caseDiagnose(s, diagnosisId) {
    const c = s.case;
    if (!c || c.phase !== "diagnose") return { ok: false };
    const def = currentCaseDef(s);
    if (diagnosisId === def.diagnosis) {
      c.casePoints += R.correctPoints;
      c.diagnosed = diagnosisId;
      c.phase = "treat";
      c.taskIdx = 0;
      say(s, D.feedback.correctDiagnosis + " (+100) — now treat the animal!", 3);
      return { ok: true };
    }
    c.casePoints = Math.max(0, c.casePoints + R.incorrectLarge);
    c.failedAttempts++;
    say(s, D.feedback.incorrectDiagnosis + " (-50)", 2.5);
    if (c.failedAttempts >= R.maxFailedTreatments) { endCase(s, false); }
    return { ok: false, penalty: R.incorrectLarge };
  }

  function caseBarStep(s, input, dt) {
    const c = s.case;
    if (!c || !c.pendingBar) return;
    const b = c.pendingBar;
    b.t += dt;
    const frac = (b.t / b.dur) % 1;
    b.marker = frac < 0.5 ? frac * 2 : 2 - frac * 2;
    c.timeLeft -= dt;
    if (input.swing) {
      const d = Math.abs(b.marker - 0.5);
      const def = currentCaseDef(s);
      const task = def.tasks[c.taskIdx];
      if (d <= R.precisionWindow) {
        // success
        c.casePoints += R.correctPoints;
        c.taskIdx++;
        c.pendingBar = null;
        say(s, "Task " + c.taskIdx + "/" + def.tasks.length + " done! (+100)", 2);
        if (c.taskIdx >= def.tasks.length) {
          c.phase = "done";
          endCase(s, true);
        }
      } else {
        c.casePoints = Math.max(0, c.casePoints + R.incorrectMedium);
        c.failedAttempts++;
        c.pendingBar = null;
        say(s, "Slipped! (-30) — try the task again.", 2.5);
        if (c.failedAttempts >= R.maxFailedTreatments) { endCase(s, false); }
      }
    }
    // overall time pressure -> failed attempt
    if (c.timeLeft <= 0 && c.phase !== "done") {
      c.timeLeft = currentCaseDef(s).tasks.length * R.timePerTask * D.difficulties.find(d=>d.id===s.diff).timeMul;
      c.failedAttempts++;
      say(s, "Time pressure — the animal's condition worsens. (" + c.failedAttempts + "/" + R.maxFailedTreatments + ")", 2.5);
      if (c.failedAttempts >= R.maxFailedTreatments) endCase(s, false);
    }
  }

  function step(s, input, dt) {
    if (s.status !== "playing") return;
    s.time += dt;
    if (s.msgT > 0) s.msgT -= dt;
    if (s.feed) { feedStep(s, input, dt); return; }
    if (s.screen === "case" && s.case) { caseBarStep(s, input, dt); return; }
    // habitat idle: nothing time-based except animal happiness decay
    for (const a of s.animals) if (a.happy > 0) a.happy -= dt;
  }

  const API = { createGame, newGame, step, startCase, startFeed, caseUseTool, caseDiagnose, DIETS, say };
  root.GF_SIM = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
