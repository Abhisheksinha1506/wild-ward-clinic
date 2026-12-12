# AI & Behavior (from source)

## Animal behavior

Animals wander and play idle animations in habitats
(`zvAnimal.cpp`, `zvHabitat.cpp`). Conditions tracked include
idle, hungry, sick/case-needed, and feeding-condition meters that
decay daily (`CONST_FEEDING_MOD = 25`, underfed below
`CONST_FEEDING_NORM = 50`).

## Case state machine

`ZVCase` extends `PPCase`: ordered `tasks` vector, `currentTask`,
`FailedAttempts`, `TreatmentType` (indoor/outdoor), leave-behind
body-part replacements, tool-use validation via `SetToolUse`
(`zvCase.cpp`). Wrong tool/part produces feedback strings from
`ToolsErrors[]`.

## Status changes

`CONST_STATUS_CHANGE_CHANCE = 4` — roughly 1-in-4 chance an animal's
status changes at end of day; extreme conditions escalate to death
after `CONST_EXTREME_TO_RIP_DELAY = 4` days.

## NPCs / vets

`zvNPC.cpp` and cutscene actors (`actor files` etc.) handle
vet dialogue in cutscenes; voice lines per vet (Hana/June/Leo)
are triggered by case events (`PlayHana`, `PlayJune`, `PlayLeo`).

## What the does differently

No wandering AI, no daily status RNG, no motion minigames — the browser version is a deterministic case-loop with a timing bar.
