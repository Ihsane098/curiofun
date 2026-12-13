'use strict';

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../services/story.service.js"), "utf8");
const fallbackStories = require("../data/fallback-stories");
const objectiveCatalog = require("../data/objective-catalog");

function fixture(aiResponse) {
  const moduleObject = { exports: {} };
  let calls = 0;
  const dependencies = {
    "./ai.service": {
      generateAIResponse: async (...args) => {
        calls += 1;
        return aiResponse(...args);
      }
    },
    "../data/fallback-stories": fallbackStories,
    "../data/objective-catalog": objectiveCatalog
  };
  vm.runInNewContext(source, {
    module: moduleObject,
    require: (name) => {
      if (!Object.prototype.hasOwnProperty.call(dependencies, name)) {
        throw new Error("Unexpected dependency: " + name);
      }
      return dependencies[name];
    },
    console: { warn() {} }
  });
  return { service: moduleObject.exports, calls: () => calls };
}

const WORLD_OBJECTIVE_TITLES = {
  "prairie-soleil": {
    theme: "Animals and nature",
    v1: "Lexique : les animaux de la forêt",
    g1: "Structures : décrire les animaux au présent simple",
    r1: "Lire : comprendre une histoire sur les animaux"
  },
  "cascade-cristal": {
    theme: "Colors and weather",
    v1: "Lexique : les couleurs",
    g1: "Structures : décrire le temps avec It is",
    r1: "Lire : comprendre un bulletin météo simple"
  },
  "sommets-etoiles": {
    theme: "Expressions and emotions",
    v1: "Lexique : les émotions et les sentiments",
    g1: "Structures : utiliser I am et I feel",
    r1: "Lire : identifier les émotions dans une histoire"
  },
  "chateau-nuages": {
    theme: "Vocabulary and revision",
    v1: "Lexique : réviser les mots essentiels",
    g1: "Structures : réviser les règles de grammaire",
    r1: "Lire : retrouver les informations dans un texte de révision"
  }
};

function context(overrides = {}) {
  const worldId = overrides.worldId || "prairie-soleil";
  const level = overrides.level || "Explorer";
  const levelKeys = { Starter: "starter", Explorer: "explorer", Adventurer: "adventurer" };
  const cefrValues = { Starter: "A1", Explorer: "A1+", Adventurer: "A2" };
  const definitions = WORLD_OBJECTIVE_TITLES[worldId] || WORLD_OBJECTIVE_TITLES["prairie-soleil"];
  // Le fixture doit toujours construire des objectifs valides : un monde inconnu
  // est testé par validateStoryInput, pas par le helper qui prépare ses données.
  const objectiveWorldId = WORLD_OBJECTIVE_TITLES[worldId] ? worldId : "prairie-soleil";
  const objectiveLevel = Object.prototype.hasOwnProperty.call(levelKeys, level) ? level : "Explorer";
  const objectives = overrides.objectives || ["v1", "g1", "r1"].map((suffix) => ({
    id: objectiveCatalog.objectiveIdFor(objectiveWorldId, objectiveLevel, suffix),
    title: definitions[suffix],
    category: suffix === "v1" ? "Vocabulary" : suffix === "g1" ? "Grammar" : "Reading"
  }));
  return {
    level,
    cefr: cefrValues[level],
    worldId,
    topic: definitions.theme,
    schoolYear: 5,
    helperLanguage: "fr",
    objectives,
    weakTopics: [objectives.find((item) => item.category === "Grammar")?.id].filter(Boolean),
    masteredTopics: [objectives.find((item) => item.category === "Vocabulary")?.id].filter(Boolean),
    ...overrides,
    worldId,
    level,
    objectives
  };
}

function validAIStory() {
  return {
    title: "The Rabbit and the Yellow Bird",
    emoji: "🐇🌳",
    objectiveIds: ["prairie-soleil-explorer-r1-rev2"], // Simule une liste incomplète renvoyée par le modèle; le serveur dérive la liste réelle des questions.
    english: "A little rabbit lives in a green forest. Every morning, it looks for fresh carrots near a tall tree. A yellow bird visits the rabbit and sings a cheerful song. They walk to a small river, drink cool water, and enjoy the warm sunshine together.",
    words: [
      { en: "rabbit", translation: "lapin" },
      { en: "forest", translation: "forêt" },
      { en: "carrots", translation: "carottes" }
    ],
    questions: [
      {
        id: "q1", objectiveId: "prairie-soleil-explorer-v1-rev2",
        question: "Which word means « lapin »?",
        options: [{id:"A",label:"Rabbit"},{id:"B",label:"Bird"},{id:"C",label:"River"}],
        correctOptionId: "A", explanation: "Rabbit signifie lapin."
      },
      {
        id: "q2", objectiveId: "prairie-soleil-explorer-g1-rev2",
        question: "Choose the correct sentence.",
        options: [{id:"A",label:"The rabbit look for carrots."},{id:"B",label:"The rabbit looks for carrots."},{id:"C",label:"The rabbit looking for carrots."}],
        correctOptionId: "B", explanation: "Avec « the rabbit », on utilise « looks » au présent simple."
      },
      {
        id: "q3", objectiveId: "prairie-soleil-explorer-r1-rev2",
        question: "What does the rabbit look for?",
        options: [{id:"A",label:"Carrots"},{id:"B",label:"Books"},{id:"C",label:"Shoes"}],
        correctOptionId: "A", explanation: "Le texte dit que le lapin cherche des carottes."
      }
    ]
  };
}

test("generates a validated AI story and preserves supplied objective IDs", async () => {
  const f = fixture(() => validAIStory());
  const result = await f.service.generateStory(context());

  assert.equal(result.source, "ai");
  assert.equal(result.worldId, "prairie-soleil");
  assert.equal(result.level, "Explorer");
  assert.deepEqual(
    Array.from(result.objectiveIds).sort(),
    ["prairie-soleil-explorer-v1-rev2", "prairie-soleil-explorer-g1-rev2", "prairie-soleil-explorer-r1-rev2"].sort()
  );
  assert.equal(result.questions.length, 3);
  assert.ok(result.questions.every((question) => question.options.length === 3));
  assert.equal(f.calls(), 1);
});

test("normalizes localized option labels returned as objects", async () => {
  const response = validAIStory();
  response.questions[0].options = [
    { id: "A", label: { en: "Rabbit", fr: "Lapin" } },
    { id: "B", label: { en: "Bird", fr: "Oiseau" } },
    { id: "C", label: { en: "River", fr: "Rivière" } }
  ];
  const f = fixture(() => response);
  const result = await f.service.generateStory(context());

  assert.equal(result.source, "ai");
  assert.equal(result.questions[0].options[0].label, "Rabbit");
});

test("fallback stories exist for all four worlds and all three levels", async () => {
  const f = fixture(() => { throw new Error("Groq unavailable"); });
  const worlds = ["prairie-soleil", "cascade-cristal", "sommets-etoiles", "chateau-nuages"];
  const levels = [
    ["Starter", "A1"],
    ["Explorer", "A1+"],
    ["Adventurer", "A2"]
  ];

  for (const worldId of worlds) {
    for (const [level, cefr] of levels) {
      const result = await f.service.generateStory(context({ worldId, level, cefr }));
      assert.equal(result.source, "fallback");
      assert.equal(result.worldId, worldId);
      assert.equal(result.level, level);
      assert.equal(result.questions.length, 3);
      const expectedReadingId = objectiveCatalog.objectiveIdFor(worldId, level, "r1");
      assert.ok(result.questions.every((question) =>
        question.options.length === 3 &&
        question.options.some((option) => option.id === question.correctOptionId) &&
        question.objectiveId === expectedReadingId
      ));
      assert.deepEqual(Array.from(result.objectiveIds), [expectedReadingId]);
    }
  }
  assert.equal(f.calls(), 12);
});

test("falls back if Groq returns an invented objective ID", async () => {
  const invalid = validAIStory();
  invalid.questions[0].objectiveId = "invented-objective";
  const f = fixture(() => invalid);
  const result = await f.service.generateStory(context());

  assert.equal(result.source, "fallback");
  assert.deepEqual(Array.from(result.objectiveIds), ["prairie-soleil-explorer-r1-rev2"]);
  assert.ok(result.questions.every((question) =>
    question.objectiveId === "prairie-soleil-explorer-r1-rev2"
  ));
});

test("rejects an unknown world, mismatched CEFR, and unknown topic IDs", () => {
  const f = fixture(() => validAIStory());

  assert.throws(() => f.service.validateStoryInput(context({ worldId: "unknown-world" })), {
    code: "INVALID_WORLD"
  });
  assert.throws(() => f.service.validateStoryInput(context({ cefr: "A2" })), {
    code: "LEVEL_MISMATCH"
  });
  assert.throws(() => f.service.validateStoryInput(context({ weakTopics: ["not-an-objective"] })), {
    code: "INVALID_INPUT"
  });
  // Le thème d'un objectif est garanti par son rattachement SQL (monde/niveau/ID/catégorie).
  // Un intitulé de compétence grammatical ou dialogué ne doit pas être rejeté par mots-clés.
  assert.doesNotThrow(() => f.service.validateStoryInput(context({
    worldId: "sommets-etoiles",
    objectives: [
      {
        id: "sommets-etoiles-explorer-g2-rev2",
        title: "Formuler une demande polie",
        category: "Grammar",
        description: "Choisir can ou could dans une demande courte."
      }
    ]
  })));
  assert.throws(() => f.service.validateStoryInput(context({
    topic: "School supplies and classrooms"
  })), {
    code: "OBJECTIVE_THEME_MISMATCH"
  });
});

test("fallback uses the requested helper language for vocabulary and explanations", async () => {
  const f = fixture(() => { throw new Error("offline"); });
  const result = await f.service.generateStory(context({ level: "Starter", cefr: "A1", helperLanguage: "es" }));

  assert.equal(result.source, "fallback");
  assert.equal(result.words[0].translation, "conejo");
  assert.match(result.questions[0].explanation, /bosque/i);
});

test('Reading fallback texts match the revised skills and formats', () => {
  const prairieStarter = fallbackStories['prairie-soleil'].Starter.english;
  assert.match(prairieStarter, /rabbit/i);
  assert.match(prairieStarter, /forest/i);
  assert.match(prairieStarter, /carrots/i);
  assert.match(prairieStarter, /jumps/i);
  assert.equal(prairieStarter.split(/[.!?]+/).filter((part) => part.trim()).length, 3);

  const prairieExplorer = fallbackStories['prairie-soleil'].Explorer.english;
  assert.match(prairieExplorer, /forest/i);
  assert.match(prairieExplorer, /eats berries/i);
  assert.match(prairieExplorer, /rests under/i);
  assert.equal(prairieExplorer.split(/[.!?]+/).filter((part) => part.trim()).length, 6);

  const cascadeAdventurer = fallbackStories['cascade-cristal'].Adventurer.english;
  assert.match(cascadeAdventurer, /Saturday/i);
  assert.match(cascadeAdventurer, /Sunday/i);
  assert.match(cascadeAdventurer, /choose Sunday/i);

  const summitsStarter = fallbackStories['sommets-etoiles'].Starter.english;
  const summitsExplorer = fallbackStories['sommets-etoiles'].Explorer.english;
  const summitsAdventurer = fallbackStories['sommets-etoiles'].Adventurer.english;
  assert.equal(summitsStarter.split('\n').length, 4);
  assert.equal(summitsExplorer.split('\n').length, 5);
  assert.equal(summitsAdventurer.split('\n').length, 7);
  assert.match(summitsExplorer, /Would you like me to walk beside you/);
  assert.match(summitsAdventurer, /finish it together/);

  const chateauStarter = fallbackStories['chateau-nuages'].Starter.english;
  assert.match(chateauStarter, /green garden/i);
  assert.match(chateauStarter, /red door/i);
  assert.match(chateauStarter, /happy bird/i);

  const chateauExplorer = fallbackStories['chateau-nuages'].Explorer.english;
  assert.match(chateauExplorer, /cloudy morning/i);
  assert.match(chateauExplorer, /feel excited/i);

  const chateauAdventurer = fallbackStories['chateau-nuages'].Adventurer.english;
  assert.match(chateauAdventurer, /first page/i);
  assert.match(chateauAdventurer, /Because the room/i);
  assert.equal(chateauAdventurer.split(/[.!?]+/).filter((part) => part.trim()).length, 6);
});
