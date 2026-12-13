'use strict';

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../services/explanation.service.js"), "utf8");
const fallbackExplanations = require("../data/fallback-explanations");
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
    "../data/fallback-explanations": fallbackExplanations,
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

function context(overrides = {}) {
  return {
    level: "Explorer",
    cefr: "A1+",
    worldId: "prairie-soleil",
    helperLanguage: "fr",
    objective: {
      id: "prairie-soleil-explorer-g1-rev2",
      title: "Structures : décrire les animaux au présent simple",
      category: "Grammar"
    },
    recentErrors: [
      { question: "She ___ to school.", studentAnswer: "go", correctAnswer: "goes" },
      { question: "He ___ football.", studentAnswer: "play", correctAnswer: "plays" }
    ],
    ...overrides
  };
}

function validAIExplanation() {
  return {
    objectiveId: "prairie-soleil-explorer-g1-rev2",
    title: "Le présent simple avec he et she",
    encouragement: "Tu progresses bien !",
    identifiedDifficulty: "Oubli du s avec he et she.",
    explanation: "Avec he, she ou it, on ajoute généralement s au verbe.",
    rule: "He / She / It + verbe avec s",
    examples: [
      { en: "I play football.", translation: "Je joue au football." },
      { en: "He plays football.", translation: "Il joue au football." }
    ],
    tip: "Vérifie le sujet avant de choisir la forme du verbe.",
    practiceQuestion: {
      question: "She ___ apples.",
      options: [{id:"A",label:"eat"},{id:"B",label:"eats"},{id:"C",label:"eating"}],
      correctOptionId: "B",
      explanation: "Avec she, on ajoute s : she eats."
    }
  };
}

test("generates a validated personalized explanation", async () => {
  const f = fixture(() => validAIExplanation());
  const result = await f.service.generateExplanation(context());

  assert.equal(result.source, "ai");
  assert.equal(result.objectiveId, "prairie-soleil-explorer-g1-rev2");
  assert.ok(result.examples.length >= 2 && result.examples.length <= 3);
  assert.equal(result.practiceQuestion.correctOptionId, "B");
  assert.equal(f.calls(), 1);
});

test("uses the reviewed fallback for a known objective when Groq is unavailable", async () => {
  const f = fixture(() => { throw new Error("Groq unavailable"); });
  const result = await f.service.generateExplanation(context());

  assert.equal(result.source, "fallback");
  assert.equal(result.objectiveId, "prairie-soleil-explorer-g1-rev2");
  assert.match(result.rule, /He \/ She \/ It/);
  assert.equal(result.practiceQuestion.correctOptionId, "B");
  assert.ok(result.examples.length >= 2 && result.examples.length <= 3);
});

test("does not allow AI to replace the objective ID", async () => {
  const invalid = validAIExplanation();
  invalid.objectiveId = "invented-objective";
  const f = fixture(() => invalid);
  const result = await f.service.generateExplanation(context());

  assert.equal(result.source, "fallback");
  assert.equal(result.objectiveId, "prairie-soleil-explorer-g1-rev2");
});

test("rejects unknown worlds, mismatched levels, and personal information", () => {
  const f = fixture(() => validAIExplanation());

  assert.throws(() => f.service.validateExplanationInput(context({ worldId: "other-world" })), {
    code: "INVALID_WORLD"
  });
  assert.throws(() => f.service.validateExplanationInput(context({ cefr: "A2" })), {
    code: "LEVEL_MISMATCH"
  });
  assert.throws(() => f.service.validateExplanationInput(context({
    recentErrors: [
      { question: "My email is child@example.com", studentAnswer: "go", correctAnswer: "goes" }
    ]
  })), {
    code: "PERSONAL_DATA_NOT_ALLOWED"
  });
});

test("rejects generic or cross-world MySQL objective IDs", () => {
  const f = fixture(() => validAIExplanation());

  assert.throws(() => f.service.validateExplanationInput(context({
    objective: { id: "present-simple", title: "Use the present simple", category: "Grammar" }
  })), {
    code: "OBJECTIVE_SCOPE_MISMATCH"
  });
  assert.throws(() => f.service.validateExplanationInput(context({
    worldId: "cascade-cristal",
    objective: {
      id: "prairie-soleil-explorer-v1-rev2",
      title: "Nommer les animaux et leurs habitats",
      category: "Vocabulary"
    }
  })), {
    code: "OBJECTIVE_SCOPE_MISMATCH"
  });
  assert.throws(() => f.service.validateExplanationInput(context({
    objective: {
      id: "prairie-soleil-explorer-g1-rev2",
      title: "Décrire les habitudes au présent simple",
      category: "Vocabulary"
    }
  })), {
    code: "OBJECTIVE_CATEGORY_MISMATCH"
  });
});

test("returns a controlled error when no reviewed fallback exists", async () => {
  const f = fixture(() => { throw new Error("Groq unavailable"); });
  await assert.rejects(
    f.service.generateExplanation(context({
      objective: { id: "prairie-soleil-explorer-g2-rev2", title: "Phrases : exprimer les goûts sur la nature", category: "Grammar" }
    })),
    { code: "NO_EXPLANATION_FALLBACK" }
  );
});

test('reviewed fallback explanations are keyed to rev2 objectives and cover their exact skills', () => {
  const bank = require('../data/fallback-explanations');
  assert.deepEqual(Object.keys(bank).sort(), [
    'prairie-soleil-explorer-g1-rev2',
    'prairie-soleil-explorer-r1-rev2',
    'prairie-soleil-explorer-v1-rev2'
  ].sort());

  assert.match(bank['prairie-soleil-explorer-g1-rev2'].en.rule, /-s \/ -es \/ -ies/);
  assert.match(bank['prairie-soleil-explorer-v1-rev2'].en.explanation, /habitat/i);
  assert.match(bank['prairie-soleil-explorer-r1-rev2'].en.explanation, /where the animal lives/i);
  assert.match(bank['prairie-soleil-explorer-r1-rev2'].practiceQuestion.question, /Where does the rabbit live/i);
});
