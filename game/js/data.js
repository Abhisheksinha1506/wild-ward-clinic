/*
   - 16 tools (TOOL_* enum, ppTypes.h)
   - ~75 body parts (TBodyPartIndex enum, ppTypes.h) — display subset used
   - 15 species, 8 habitats, 31 case paths (ZVCaseList, zvResources.cpp)
   - vets Hana/Leo/June, 5 foods, scoring +100/-10/-30/-50,
     4 failed treatments -> death, 8 dead -> game over
   Case contents invented (.wcdf binaries absent). */
(function (root) {
  "use strict";

  const DATA = {
    title: "Wild Ward Clinic",
    subtitle: "Every animal needs a good doctor",

    vets: [
      { id: "hana", name: "HANA" },
      { id: "leo",  name: "LEO"  },
      { id: "june", name: "JUNE" }
    ],
    difficulties: [
      { id: "easy",   name: "EASY",   timeMul: 1.4, hintBonus: true },
      { id: "normal", name: "NORMAL", timeMul: 1.0, hintBonus: false }
    ],

    species: [
      { id: "bear",      name: "Grizzly Bear",    habitat: "arctic1", shape: "quadruped", color: "#7a5a3a" },
      { id: "polarbear", name: "Polar Bear",      habitat: "arctic2", shape: "quadruped", color: "#e8e4da" },
      { id: "lion",      name: "Lion",            habitat: "africa1", shape: "quadruped", color: "#c89a5a" },
      { id: "tiger",     name: "Tiger",           habitat: "indomalaya", shape: "quadruped", color: "#e08a3c" },
      { id: "panda",     name: "Giant Panda",     habitat: "asia",    shape: "quadruped", color: "#e8e8e8" },
      { id: "elephant",  name: "Elephant",        habitat: "africa2", shape: "quadruped", color: "#9a8a7a" },
      { id: "zebra",     name: "Zebra",           habitat: "africa1", shape: "quadruped", color: "#e8e8f0" },
      { id: "monkey",    name: "Monkey",          habitat: "asia",    shape: "primate",   color: "#8a6a4a" },
      { id: "orangutan", name: "Orangutan",       habitat: "indomalaya", shape: "primate", color: "#a8763c" },
      { id: "crocodile", name: "Crocodile",       habitat: "reptile", shape: "croc",     color: "#5a7a3c" },
      { id: "komodo",    name: "Komodo Dragon",   habitat: "reptile", shape: "lizard",   color: "#6a7a4a" },
      { id: "tortoise",  name: "Tortoise",        habitat: "reptile", shape: "tortoise", color: "#7a8a5a" },
      { id: "eagle",     name: "Eagle",           habitat: "pacific", shape: "bird",     color: "#6a5a4a" },
      { id: "penguin",   name: "Penguin",         habitat: "pacific", shape: "bird",     color: "#3a4a5a" },
      { id: "seaotter",  name: "Sea Otter",       habitat: "pacific", shape: "otter",    color: "#8a7a6a" }
    ],
    habitats: [
      { id: "asia",      name: "ASIA" },
      { id: "pacific",   name: "PACIFIC" },
      { id: "africa1",   name: "AFRICAN SAVANNAH" },
      { id: "africa2",   name: "AFRICA II" },
      { id: "arctic1",   name: "ARCTIC WORLD" },
      { id: "arctic2",   name: "ARCTIC WORLD II" },
      { id: "reptile",   name: "REPTILE HOUSE" },
      { id: "indomalaya",name: "INDOMALAYA" }
    ],

    // 16 tools — verbatim TOOL_* enum order from ppTypes.h
    tools: [
      { id: "glove",       name: "Glove",          kind: "inspect", icon: "✋" },
      { id: "stethoscope", name: "Stethoscope",    kind: "diagnose", icon: "◉" },
      { id: "testsyringe", name: "Test Syringe",   kind: "diagnose", icon: "🩸" },
      { id: "xray",        name: "X-Ray",          kind: "diagnose", icon: "▣" },
      { id: "sponge",      name: "Sponge",         kind: "treat",    icon: "≈" },
      { id: "clippers",    name: "Clippers",       kind: "treat",    icon: "✂" },
      { id: "medsyringe",  name: "Medication Syringe", kind: "treat", icon: "💉" },
      { id: "oralmed",     name: "Oral Medication",kind: "treat",    icon: "💊" },
      { id: "topmed",      name: "Topical Medication", kind: "treat", icon: "🧴" },
      { id: "iv",          name: "IV",             kind: "treat",    icon: "💧" },
      { id: "forceps",     name: "Forceps",        kind: "treat",    icon: "⚒" },
      { id: "scalpel",     name: "Scalpel",        kind: "treat",    icon: "🔪" },
      { id: "suture",      name: "Suture",         kind: "treat",    icon: "🪡" },
      { id: "bandage",     name: "Bandage",        kind: "treat",    icon: "🩹" },
      { id: "scissors",    name: "Scissors",       kind: "treat",    icon: "✂" },
      { id: "forceps_special", name: "Special Forceps", kind: "treat", icon: "⚕" }
    ],

    // display body parts (subset of TBodyPartIndex enum, real names)
    parts: [
      { id: "head", name: "Head" }, { id: "eyes", name: "Eyes" },
      { id: "ears", name: "Ears" }, { id: "nose", name: "Nose" },
      { id: "mouth", name: "Mouth" }, { id: "jaw_upper", name: "Upper Jaw" },
      { id: "jaw_lower", name: "Lower Jaw" }, { id: "teeth", name: "Teeth" },
      { id: "broken_tooth", name: "Broken Tooth" }, { id: "overgrown_teeth", name: "Overgrown Teeth" },
      { id: "abscessed_tooth", name: "Abscessed Tooth" }, { id: "gums", name: "Gums" },
      { id: "neck", name: "Neck" }, { id: "chest", name: "Chest" },
      { id: "back", name: "Back" }, { id: "abdomen", name: "Abdomen" },
      { id: "wound", name: "Wound" }, { id: "tail", name: "Tail" },
      { id: "trunk", name: "Trunk" }, { id: "beak", name: "Beak" },
      { id: "wing_l", name: "Left Wing" }, { id: "wing_r", name: "Right Wing" },
      { id: "carapace", name: "Carapace" }, { id: "claws", name: "Claws" },
      { id: "leg_l_front", name: "Front Left Leg" }, { id: "leg_r_front", name: "Front Right Leg" },
      { id: "leg_l_back", name: "Rear Left Leg" }, { id: "leg_r_back", name: "Rear Right Leg" },
      { id: "paw_l_front", name: "Front Left Paw" }, { id: "paw_r_front", name: "Front Right Paw" },
      { id: "foot_l_front", name: "Front Left Foot" }, { id: "foot_r_front", name: "Front Right Foot" },
      { id: "foot_l_back", name: "Rear Left Foot" }, { id: "foot_r_back", name: "Rear Right Foot" },
      { id: "hoof_l_front", name: "Front Left Hoof" }, { id: "hoof_r_front", name: "Front Right Hoof" },
      { id: "hand_l", name: "Left Hand" }, { id: "hand_r", name: "Right Hand" }
    ],

    // diagnosis conditions (invented set matching tool coverage)
    diagnoses: [
      "Wound", "Infected Wound", "Broken Tooth", "Abscessed Tooth",
      "Overgrown Teeth", "Parasites", "Foreign Object", "Fracture",
      "Skin Infection", "Dental Disease"
    ],

    foods: [
      { id: "fish",   name: "Fish" }, { id: "meat",  name: "Meat" },
      { id: "grain",  name: "Grain" }, { id: "hay",   name: "Hay" },
      { id: "millet", name: "Millet" }
    ],

    // Case contents — invented but faithful: ordered treatment tasks
    // (tool+part), clues (diagnostic tool+part -> symptom text),
    // true diagnosis. Modeled on ZVCaseList names (2 cases/species).
    cases: [
      { id: "bear#01", species: "bear", title: "Bear #01",
        clues: [
          { tool: "stethoscope", part: "chest", text: "Heart sounds are strong and steady." },
          { tool: "xray", part: "leg_l_back", text: "X-Ray shows no bone damage in the rear left leg." },
          { tool: "testsyringe", part: "chest", text: "Blood test results are normal." }
        ],
        diagnosis: "Infected Wound",
        tasks: [
          { tool: "glove", part: "wound" },
          { tool: "sponge", part: "wound" },
          { tool: "scalpel", part: "wound" },
          { tool: "suture", part: "wound" },
          { tool: "bandage", part: "wound" }
        ] },
      { id: "bear#02", species: "bear", title: "Bear #02",
        clues: [
          { tool: "xray", part: "jaw_upper", text: "X-Ray reveals a cracked upper jaw." },
          { tool: "stethoscope", part: "chest", text: "Animal is favoring its jaw while breathing." }
        ],
        diagnosis: "Fracture",
        tasks: [
          { tool: "glove", part: "jaw_upper" },
          { tool: "clippers", part: "jaw_upper" },
          { tool: "medsyringe", part: "jaw_upper" },
          { tool: "bandage", part: "jaw_upper" }
        ] },
      { id: "polarbear#01", species: "polarbear", title: "Polar Bear #01",
        clues: [
          { tool: "testsyringe", part: "chest", text: "Blood work shows elevated white cells." },
          { tool: "xray", part: "back", text: "X-Ray shows a swollen spot near the spine." }
        ],
        diagnosis: "Abscessed Tooth",
        tasks: [
          { tool: "glove", part: "abscessed_tooth" },
          { tool: "forceps", part: "abscessed_tooth" },
          { tool: "medsyringe", part: "abscessed_tooth" },
          { tool: "bandage", part: "abscessed_tooth" }
        ] },
      { id: "lion#01", species: "lion", title: "Lion #01",
        clues: [
          { tool: "xray", part: "paw_l_front", text: "X-Ray detects a thorn fragment in the paw." },
          { tool: "stethoscope", part: "chest", text: "Limping on the front left leg." }
        ],
        diagnosis: "Foreign Object",
        tasks: [
          { tool: "glove", part: "paw_l_front" },
          { tool: "clippers", part: "paw_l_front" },
          { tool: "forceps_special", part: "paw_l_front" },
          { tool: "bandage", part: "paw_l_front" }
        ] },
      { id: "tiger#01", species: "tiger", title: "Tiger #01",
        clues: [
          { tool: "xray", part: "teeth", text: "X-Ray shows an impacted molar." },
          { tool: "stethoscope", part: "head", text: "Reluctant to chew; head tilted." }
        ],
        diagnosis: "Dental Disease",
        tasks: [
          { tool: "glove", part: "teeth" },
          { tool: "forceps", part: "teeth" },
          { tool: "oralmed", part: "teeth" },
          { tool: "bandage", part: "jaw_lower" }
        ] },
      { id: "panda#01", species: "panda", title: "Panda #01",
        clues: [
          { tool: "xray", part: "leg_l_back", text: "X-Ray shows a hairline crack near the hock." },
          { tool: "stethoscope", part: "chest", text: "Non-weight-bearing on the rear left." }
        ],
        diagnosis: "Fracture",
        tasks: [
          { tool: "glove", part: "leg_l_back" },
          { tool: "clippers", part: "leg_l_back" },
          { tool: "scalpel", part: "leg_l_back" },
          { tool: "suture", part: "leg_l_back" },
          { tool: "bandage", part: "leg_l_back" }
        ] },
      { id: "elephant#01", species: "elephant", title: "Elephant #01",
        clues: [
          { tool: "xray", part: "trunk", text: "X-Ray shows a swelling inside the trunk." },
          { tool: "testsyringe", part: "chest", text: "Blood test indicates infection." }
        ],
        diagnosis: "Skin Infection",
        tasks: [
          { tool: "glove", part: "trunk" },
          { tool: "sponge", part: "trunk" },
          { tool: "topmed", part: "trunk" },
          { tool: "bandage", part: "trunk" }
        ] },
      { id: "zebra#01", species: "zebra", title: "Zebra #01",
        clues: [
          { tool: "stethoscope", part: "abdomen", text: "Gut sounds are sluggish." },
          { tool: "xray", part: "abdomen", text: "X-Ray shows an object lodged in the gut." }
        ],
        diagnosis: "Foreign Object",
        tasks: [
          { tool: "glove", part: "abdomen" },
          { tool: "oralmed", part: "mouth" },
          { tool: "iv", part: "chest" },
          { tool: "bandage", part: "abdomen" }
        ] },
      { id: "monkey#01", species: "monkey", title: "Monkey #01",
        clues: [
          { tool: "xray", part: "hand_l", text: "X-Ray shows a splinter in the left hand." },
          { tool: "testsyringe", part: "chest", text: "Mild fever detected." }
        ],
        diagnosis: "Wound",
        tasks: [
          { tool: "glove", part: "hand_l" },
          { tool: "sponge", part: "hand_l" },
          { tool: "scalpel", part: "hand_l" },
          { tool: "suture", part: "hand_l" },
          { tool: "bandage", part: "hand_l" }
        ] },
      { id: "crocodile#01", species: "crocodile", title: "Crocodile #01",
        clues: [
          { tool: "xray", part: "carapace", text: "X-Ray shows a crack in the carapace." },
          { tool: "stethoscope", part: "chest", text: "Reduced activity; basking less." }
        ],
        diagnosis: "Fracture",
        tasks: [
          { tool: "glove", part: "carapace" },
          { tool: "clippers", part: "carapace" },
          { tool: "scalpel", part: "carapace" },
          { tool: "suture", part: "carapace" },
          { tool: "bandage", part: "carapace" }
        ] },
      { id: "tortoise#01", species: "tortoise", title: "Tortoise #01",
        clues: [
          { tool: "xray", part: "carapace", text: "Shell shows a soft spot near the rear." },
          { tool: "stethoscope", part: "chest", text: "Breathing is shallow." }
        ],
        diagnosis: "Skin Infection",
        tasks: [
          { tool: "glove", part: "carapace" },
          { tool: "sponge", part: "carapace" },
          { tool: "topmed", part: "carapace" },
          { tool: "bandage", part: "carapace" }
        ] },
      { id: "eagle#01", species: "eagle", title: "Eagle #01",
        clues: [
          { tool: "xray", part: "wing_l", text: "X-Ray shows a hairline fracture in the left wing." },
          { tool: "stethoscope", part: "chest", text: "Cannot gain altitude." }
        ],
        diagnosis: "Fracture",
        tasks: [
          { tool: "glove", part: "wing_l" },
          { tool: "clippers", part: "wing_l" },
          { tool: "scalpel", part: "wing_l" },
          { tool: "suture", part: "wing_l" },
          { tool: "bandage", part: "wing_l" }
        ] },
      { id: "penguin#01", species: "penguin", title: "Penguin #01",
        clues: [
          { tool: "xray", part: "foot_l_front", text: "X-Ray shows a broken toe bone." },
          { tool: "testsyringe", part: "chest", text: "Blood test normal." }
        ],
        diagnosis: "Fracture",
        tasks: [
          { tool: "glove", part: "foot_l_front" },
          { tool: "clippers", part: "foot_l_front" },
          { tool: "medsyringe", part: "foot_l_front" },
          { tool: "bandage", part: "foot_l_front" }
        ] },
      { id: "seaotter#01", species: "seaotter", title: "Sea Otter #01",
        clues: [
          { tool: "xray", part: "paw_l_front", text: "X-Ray shows a hook fragment in the paw." },
          { tool: "stethoscope", part: "chest", text: "Grooming behavior reduced." }
        ],
        diagnosis: "Foreign Object",
        tasks: [
          { tool: "glove", part: "paw_l_front" },
          { tool: "clippers", part: "paw_l_front" },
          { tool: "forceps", part: "paw_l_front" },
          { tool: "bandage", part: "paw_l_front" }
        ] }
    ],

    // real constants from zvConsts.h
    rules: {
      maxFailedTreatments: 4,   // CONST_MAX_FAILED_TREATMENTS
      maxLostAnimals: 8,        // CONST_MAX_LOST_ANIMALS
      correctPoints: 100,       // ppCaseManager.cpp
      incorrectSmall: -10,
      incorrectMedium: -30,
      incorrectLarge: -50,
      precisionWindow: 0.14,    // fraction of bar — perfect zone half-width
      timePerTask: 12           // seconds per treatment task (arcade)
    },

    feedback: {
      noNeed: "There's no need for that here.",
      wrongPart: "That won't help there.",
      correct: "Correct!",
      incorrectDiagnosis: "Incorrect diagnosis.",
      correctDiagnosis: "Correct diagnosis!",
      animalDied: "The animal did not survive.",
      caseComplete: "Case complete — the animal returns to its habitat."
    },

    colors: {
      bg: "#20301c", panel: "#2a3d24", ink: "#f0e6d2", dim: "#9ab08a",
      good: "#7ee08a", bad: "#ff6a55", accent: "#e8c96a", clinic: "#f4f0e0"
    }
  };

  root.GF_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
})(typeof window !== "undefined" ? window : globalThis);
