# Content Catalog (from real source)

## Player characters — vets (3)

Hana, Leo, June (`TVET_INDEX_*`). Six avatar model sets exist
(male/female × white/black/Asian); selection on the main menu.

## Species — 15 wild ward clinic

Grizzly bear, Polar bear, Lion, Tiger, Panda, Elephant, Crocodile,
Komodo dragon, Eagle, Penguin, Sea otter, Monkey, Orangutan,
Tortoise, Zebra. Each has a model bundle, case files, cutscene
scripts, and habitat placement.

## Habitats — 8

Asia, Pacific, Africa (Savannah), Africa II, Arctic World,
Arctic World II, Reptile House, Indomalaya. Plus a vet's office,
waiting room, and bonus-game rooms.

## Body parts — ~78 (TBodyPartIndex enum, verbatim)

Head, eyes, ears, beak, mouth, jaw upper/lower, nose, teeth,
abscessed/overgrown/broken tooth, gums, neck, chest, abdomen, back,
anterior/posterior, tail, trunk, wings, carapace, claws/hooves/
paws (front/rear × left/right), legs/arms/hands/feet, wound,
gills, chelicerae, pedipalps, pinion area, and utility parts
(feed, water, tank, rock, stool, shave_area). Each species shows
only the applicable subset.

## Tools — 16 (TOOL_* enum, verbatim)

Glove, Stethoscope, Test Syringe, X-Ray, Sponge, Clippers,
Medication Syringe, Oral Medication, Topical Medication, IV,
Forceps, Scalpel, Suture, Bandage, Scissors, Special Forceps.
Each has a dedicated minigame in `ppToolGames.cpp` (e.g., suture
asks for stitch placement, bandage for coverage).

## Cases — 31 (ZVCaseList)

Two cases per species for most species (bear, polarbear, seaotter,
panda, lion, elephant, penguin, zebra, monkey, komodo,
crocodile, orangutan, tortoise, tiger, eagle), with `$T1`
technician variants and zebra limb-specific variants (LB/RB/LF/RF).

## Food — 5

Fish, meat, grain, hay, millet. Animals refuse wrong food;
feeding is an aim/timing minigame.

## Bonus minigames (from ppScene_* files)

Memory, Jigsaw, Go Fish, Trivia, Hidden Photo, Clean Pool,
Cat game, Dog game.

## Fail states (zvConsts.h)

4 failed treatments → animal dies; 8 dead animals → game over;
extreme condition → death after 4 days; feeding condition decays
25/day, underfed below 50.
