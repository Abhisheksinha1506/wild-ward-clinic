# Build Plan — Wild Ward Clinic

## Architecture

Vanilla JS static site, zero dependencies.

- `js/data.js` — vets, difficulties, 15 species, 8 habitats, 16
  tools, 34 body parts, 10 diagnoses, 5 foods, 13 invented cases,
  real scoring/fail constants
- `js/sim.js` — pure sim (`GF_SIM.step` + action API): screens,
  case state machine (examine/diagnose/treat), precision bars,
  feeding, scoring, fail states
- `js/render.js` — canvas UI with clickable regions
- `js/game.js` — input/click shell
- `tests/smoke.js` — headless Node test

## Fidelity notes

- Case contents invented (`.wcdf` binaries absent).
- Per-tool motion minigames replaced by one precision-bar mechanic.

## Verification

`node game/tests/smoke.js` — boot, data integrity, full case flow,
death path, feeding, stability.
