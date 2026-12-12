# Game Design

## The real loop (from source + how-to-play doc)

1. **Habitat hub** — walk the vet avatar; sick animals trigger
   cases; feeding stations, pool, and minigame spots are
   interactable.
2. **Case, phase 1 — Examine** — camera frames the animal; inspect
   ~75 body parts with diagnostic tools (magnifier/glove,
   stethoscope, test syringe, X-Ray); symptoms panel accumulates
   findings.
3. **Case, phase 2 — Diagnose** — choose the condition; the game
   compares against the case's stored diagnosis.
4. **Case, phase 3 — Treat** — ordered task list (tool + body
   part); each task is a small motion minigame with a time limit.
5. **Case end** — animal returns to habitat; points tallied;
   wrong answers loop back inside the case.

## Scoring (ppCaseManager.cpp, verbatim)

- Correct action: **+100**
- Incorrect small: **−10**, medium: **−30**, large: **−50**
- Max points = tasks × 100
- End-of-case bonus messages at 100/200/300+ points

## The

`game/` implements the loop as a point-and-click browser game:

- **Screens**: title → vet/difficulty select → habitat hub →
  case (examine/diagnose/treat) → feeding → game over.
- **Examine**: pick a tool, click a body-part hotspot; correct
  diagnostic combos reveal real-style symptom text (+25 each).
- **Diagnose**: 10-condition panel; correct +100, wrong −50 and
  counts as a failed attempt.
- **Treat**: ordered tasks; correct tool+part starts a precision
  timing bar (SPACE in the green zone); tiered penalties for
  wrong tool/part; 4 failures = the animal dies.
- **Feeding**: choose the species-correct food, then time the
  throw; +50 on a catch.
- **Persistence of rules**: 8 dead animals = game over; day
  counter advances every 7 cases and marks new sickness/hunger.

## What was invented

All 13 case definitions (clues, diagnoses, task lists) — the `.wcdf` binaries are absent.
