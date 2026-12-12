/* smoke.js — headless test for Wild Ward Clinic sim. Run: node tests/smoke.js */
"use strict";
require("../js/data.js");
const { newGame, step, startCase, startFeed, caseUseTool, caseDiagnose } = require("../js/sim.js");
const D = require("../js/data.js");
const assert = require("assert");

const DT = 1 / 60;
let pass = 0, fail = 0;
function check(name, fn) {
  try { fn(); pass++; console.log("  ok -", name); }
  catch (e) { fail++; console.log("  FAIL -", name, ":", e.message); }
}

console.log("wild-ward-clinic smoke test");

check("newGame boots with sick animals marked", () => {
  const s = newGame("hana", "easy");
  assert.strictEqual(s.status, "playing");
  assert.strictEqual(s.screen, "habitat");
  const sick = s.animals.filter(a => a.status === "sick");
  assert(sick.length >= 3, "expected sick animals, got " + sick.length);
});

check("all case species exist in species table", () => {
  const spIds = new Set(D.species.map(x => x.id));
  for (const c of D.cases) assert(spIds.has(c.species), "case " + c.id + " bad species");
});

check("case data integrity: tasks/clues reference real tools+parts", () => {
  const tools = new Set(D.tools.map(t => t.id));
  const parts = new Set(D.parts.map(p => p.id));
  for (const c of D.cases) {
    assert(D.diagnoses.includes(c.diagnosis), c.id + " bad diagnosis");
    for (const t of c.tasks) { assert(tools.has(t.tool), c.id + " bad tool " + t.tool); assert(parts.has(t.part), c.id + " bad part " + t.part); }
    for (const cl of c.clues) { assert(tools.has(cl.tool)); assert(parts.has(cl.part)); }
  }
});

check("full case flow: examine -> diagnose -> treat -> done", () => {
  const s = newGame("leo", "normal");
  const sick = s.animals.find(a => a.status === "sick");
  assert(startCase(s, sick.species));
  const c = s.case, def = D.cases.find(x => x.id === c.defId);
  assert.strictEqual(c.phase, "examine");
  // gather all clues
  for (const cl of def.clues) caseUseTool(s, cl.tool, cl.part);
  assert.strictEqual(c.phase, "diagnose");
  // wrong diagnosis penalizes
  const wrong = D.diagnoses.find(d => d !== def.diagnosis);
  caseDiagnose(s, wrong);
  assert.strictEqual(c.phase, "diagnose");
  // correct diagnosis -> treat
  caseDiagnose(s, def.diagnosis);
  assert.strictEqual(c.phase, "treat");
  // perform tasks with perfect precision
  for (let i = 0; i < def.tasks.length; i++) {
    const task = def.tasks[s.case.taskIdx];
    const r = caseUseTool(s, task.tool, task.part);
    assert(r.needPrecision, "expected precision bar");
    // swing at marker center: run until marker near 0.5 then swing
    let guard = 0;
    while (s.case && s.case.pendingBar && guard++ < 600) {
      const m = s.case.pendingBar.marker || 0;
      step(s, { swing: m > 0 && Math.abs(m - 0.5) < 0.05 }, DT);
    }
    assert(!s.case || !s.case.pendingBar, "bar never resolved");
  }
  assert(!s.case, "case should be done");
  assert(s.casesDone === 1);
  assert(s.points > 0);
});

check("4 failed treatments kill the animal -> game over at 8", () => {
  const s = newGame("june", "easy");
  // force a case then spam wrong tool/part combos
  const sick = s.animals.find(a => a.status === "sick");
  startCase(s, sick.species);
  s.case.phase = "treat"; s.case.taskIdx = 0;
  const def = D.cases.find(x => x.id === s.case.defId);
  const wrongTool = D.tools.find(t => t.id !== def.tasks[0].tool).id;
  const wrongPart = D.parts.find(p => p.id !== def.tasks[0].part).id;
  for (let i = 0; i < 4; i++) caseUseTool(s, wrongTool, wrongPart);
  assert.strictEqual(s.deadCount, 1);
  assert(!s.case);
  assert.strictEqual(s.animals.find(a => a.species === sick.species).status, "dead");
});

check("feeding: correct food + good timing = points", () => {
  const s = newGame("hana", "easy");
  const animal = s.animals.find(a => a.status !== "dead");
  animal.status = "hungry";
  assert(startFeed(s, animal.species));
  const diet = require("../js/sim.js").DIETS[animal.species];
  // choose food via direct state (game.js normally sets it)
  s.feed.food = diet; s.feed.phase = "throw"; s.feed.barT = 0;
  let guard = 0;
  while (s.feed && guard++ < 600) {
    const m = s.feed.marker;
    step(s, { swing: m !== undefined && Math.abs(m - 0.5) < 0.05 }, DT);
  }
  assert(!s.feed, "feed never resolved");
  assert.strictEqual(animal.status, "idle");
  assert(s.points >= 50);
});

check("wrong food is refused", () => {
  const s = newGame("hana", "easy");
  const animal = s.animals.find(a => a.status !== "dead");
  animal.status = "hungry";
  startFeed(s, animal.species);
  const diet = require("../js/sim.js").DIETS[animal.species];
  const wrong = D.foods.find(f => f.id !== diet).id;
  s.feed.food = wrong; s.feed.phase = "throw"; s.feed.barT = 0;
  let guard = 0;
  while (s.feed && guard++ < 600) step(s, { swing: true }, DT);
  assert.strictEqual(animal.status, "hungry", "wrong food should leave animal hungry");
});

check("stability: 120s habitat idle no crash", () => {
  const s = newGame("hana", "easy");
  for (let i = 0; i < 60 * 120; i++) step(s, {}, DT);
  assert(Number.isFinite(s.points));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
