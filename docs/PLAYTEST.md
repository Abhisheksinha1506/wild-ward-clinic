# Playtest Notes — Wild Ward Clinic

## How to run

Open `game/index.html` in a browser, or serve `game/` statically.

## Controls

- Click: everything (title, vet/difficulty, animals, tools, body
  parts, diagnoses, foods)
- SPACE: precision-bar timing (treatment tasks, food throws)

## Flow

1. Pick a vet (Hana/Leo/June) and difficulty.
2. Click a 🦠 sick animal → EXAMINE with diagnostic tools on body
   parts → DIAGNOSE → TREAT ordered tasks (SPACE in the green
   zone) → animal returns, points tally.
3. Click a 🍖 hungry animal → pick the right food → time the
   throw.
4. 4 failed treatments kills an animal; 8 deaths = game over.

## Automated coverage

`game/tests/smoke.js` covers boot, data integrity vs. real enums,
full case completion, death path, feeding, stability.
