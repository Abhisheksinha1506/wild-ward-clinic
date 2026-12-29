# Wild Ward Clinic

![Concept art: A young vet checks a lion cub's heartbeat while a panda, a penguin and an elephant wait their turn.](docs/concept-art.svg)

Examine, diagnose and treat sick zoo animals with the right tool on the right spot.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://wild-ward-clinic.vercel.app


![wild-ward-clinic Architecture](docs/architecture.svg)

## Features

- **Faithful case loop** — EXAMINE with diagnostic tools on
  body-part hotspots, DIAGNOSE from a 10-condition panel, then
  TREAT an ordered task list under time pressure.
- **Precision timing** — treatment tasks and food throws use a
  sweeping marker; hit SPACE in the green zone.
- **Failure states** — tiered point penalties, four-strike animal
  death, eight-death game over, day counter with new cases and
  feeding duties.
- **Feeding minigame** — species-correct food plus a timed throw.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no server
required.

| Situation | Control |
|---|---|
| Everything (menus, animals, tools, parts, diagnoses, food) | Mouse click |
| Precision timing (treatment tasks, food throws) | SPACE |

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Pick a vet and difficulty, then click a sick (🦠) animal.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

Each case follows the real three-phase structure. In EXAMINE you
select a diagnostic tool (stethoscope, test syringe, X-Ray) and
click body parts — correct combinations reveal symptom findings.
In DIAGNOSE you pick the animal's condition from ten options.
In TREAT you work through an ordered list of tool-on-body-part
tasks, confirming each with a timed SPACE press. Correct actions
earn 100 points; wrong tool or wrong area costs 10–50 depending on
how close you were. Four failed attempts and the animal dies; eight
deaths and your shift ends.

Between cases, animals marked 🍖 hungry can be fed — choose the
species-appropriate food and time the throw for 50 points.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Vets, species, habitats, tools, parts, cases, rules
  js/sim.js      Pure simulation core (GF_SIM.step + actions)
  js/render.js   Canvas UI with clickable regions
  js/game.js     Input/click shell
  tests/smoke.js Headless Node smoke test
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 06-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
