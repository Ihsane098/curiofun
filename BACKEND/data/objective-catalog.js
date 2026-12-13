'use strict';

// Catalogue pedagógique MySQL 006 — révision rev2.
// Les 72 identifiants actifs se terminent par "-rev2".
// Les anciens identifiants sans ce suffixe restent historiques et ne sont plus acceptés.

const CATALOGUE_REVISION = 'rev2';

const WORLD_THEMES = {
  'prairie-soleil': {
    theme: 'Animals and nature',
    keywords: [
      'animal', 'animals', 'animaux', 'pet', 'pets', 'wildlife',
      'nature', 'forest', 'forêt', 'habitat', 'habitats', 'faune',
      'rabbit', 'bird', 'fox', 'owl', 'farm', 'nest', 'pond'
    ]
  },
  'cascade-cristal': {
    theme: 'Colors and weather',
    keywords: [
      'color', 'colors', 'colour', 'colours', 'couleur', 'couleurs',
      'weather', 'météo', 'meteo', 'forecast', 'prévision', 'prevision',
      'rain', 'rainy', 'pluie', 'cloud', 'cloudy', 'nuage', 'nuages',
      'sun', 'sunny', 'soleil', 'wind', 'windy', 'vent', 'temperature',
      'umbrella', 'parapluie', 'coat', 'boots', 'storm', 'snow', 'fog',
      'hot', 'cold', 'warm', 'cool'
    ]
  },
  'sommets-etoiles': {
    theme: 'Expressions and emotions',
    keywords: [
      'emotion', 'emotions', 'émotion', 'émotions', 'feeling', 'feelings',
      'feel', 'sentiment', 'sentiments', 'mood', 'humeur', 'expression',
      'polite', 'politesse', 'greeting', 'salutation', 'hello', 'please',
      'thank', 'sorry', 'help', 'aide', 'support', 'dialogue',
      'conversation', 'friend', 'ami', 'amitié'
    ]
  },
  'chateau-nuages': {
    theme: 'Vocabulary and revision',
    keywords: [
      'vocabulaire', 'lexique', 'révision', 'revision', 'review',
      'réviser', 'reviser', 'word', 'words', 'vocabulary', 'grammar',
      'grammaire', 'reading', 'lecture', 'speaking', 'oral', 'story',
      'histoire', 'adventure', 'aventure', 'skills', 'compétences',
      'competences', 'four worlds', 'quatre mondes'
    ]
  }
};

const LEVEL_KEYS = Object.freeze({
  Starter: 'starter',
  Explorer: 'explorer',
  Adventurer: 'adventurer'
});

// suffix = suffixe logique utilisé dans les contenus de secours.
// sqlSuffix = suffixe exact stocké dans world_objectives par la migration 006.
const OBJECTIVE_SUFFIXES = Object.freeze({
  v1: { sqlSuffix: 'v1-rev2', category: 'Vocabulary' },
  v2: { sqlSuffix: 'v2-rev2', category: 'Vocabulary' },
  g1: { sqlSuffix: 'g1-rev2', category: 'Grammar' },
  g2: { sqlSuffix: 'g2-rev2', category: 'Grammar' },
  r1: { sqlSuffix: 'r1-rev2', category: 'Reading' },
  s1: { sqlSuffix: 's1-rev2', category: 'Speaking' }
});

const SUFFIX_CATEGORIES = Object.freeze({
  v1: 'Vocabulary',
  v2: 'Vocabulary',
  g1: 'Grammar',
  g2: 'Grammar',
  r1: 'Reading',
  s1: 'Speaking'
});

const SQL_SUFFIX_CATEGORIES = Object.freeze(
  Object.fromEntries(
    Object.entries(OBJECTIVE_SUFFIXES).map(([logicalSuffix, item]) => [
      item.sqlSuffix,
      item.category
    ])
  )
);

const WORLD_IDS = Object.freeze(Object.keys(WORLD_THEMES));
const SQL_SUFFIXES = Object.freeze(
  Object.values(OBJECTIVE_SUFFIXES).map((item) => item.sqlSuffix)
);

const OBJECTIVE_IDS = new Set(
  WORLD_IDS.flatMap((worldId) =>
    Object.values(LEVEL_KEYS).flatMap((levelKey) =>
      SQL_SUFFIXES.map((suffix) => `${worldId}-${levelKey}-${suffix}`)
    )
  )
);

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

// Cette fonction valide uniquement le thème général donné au générateur.
// Elle ne doit JAMAIS servir à rejeter le titre ou la description d'un objectif SQL :
// le rattachement pédagogique d'un objectif est établi par world_id, english_level,
// id et category dans la migration 006. Par exemple, "formuler une demande polie"
// est bien un objectif du monde des émotions même si le titre ne contient pas
// le mot "émotion".
function matchesWorldTheme(value, worldId) {
  const theme = WORLD_THEMES[worldId];
  if (!theme || typeof value !== 'string' || !value.trim()) return false;

  const searchableText = normalize(value);
  const tokens = new Set(searchableText.match(/[a-z0-9]+/g) || []);
  return theme.keywords.some((keyword) => {
    const normalizedKeyword = normalize(keyword);
    return normalizedKeyword.includes(' ')
      ? searchableText.includes(normalizedKeyword)
      : tokens.has(normalizedKeyword);
  });
}

// Accepte les suffixes logiques (r1) présents dans les contenus de secours,
// ainsi que les suffixes SQL complets (r1-rev2). Produit toujours le nouvel ID V2.
function objectiveIdFor(worldId, level, suffix) {
  const levelKey = LEVEL_KEYS[level];
  const suffixInfo = OBJECTIVE_SUFFIXES[suffix] ||
    Object.values(OBJECTIVE_SUFFIXES).find((item) => item.sqlSuffix === suffix);

  if (!WORLD_THEMES[worldId] || !levelKey || !suffixInfo) {
    throw Object.assign(new Error('Unknown world, level, or V2 objective suffix'), {
      code: 'INVALID_OBJECTIVE'
    });
  }
  return `${worldId}-${levelKey}-${suffixInfo.sqlSuffix}`;
}

function validateObjective(objective, worldId, level) {
  if (!objective || typeof objective !== 'object' || Array.isArray(objective)) {
    throw Object.assign(new Error('Objective must be an object'), { code: 'INVALID_OBJECTIVE' });
  }

  const id = typeof objective.id === 'string' ? objective.id.trim() : '';
  const title = typeof objective.title === 'string' ? objective.title.trim() : '';
  const category = typeof objective.category === 'string' ? objective.category.trim() : '';
  const description = typeof objective.description === 'string'
    ? objective.description.trim()
    : '';
  const levelKey = LEVEL_KEYS[level];

  if (!WORLD_THEMES[worldId] || !levelKey) {
    throw Object.assign(new Error('Unknown objective world or level'), { code: 'INVALID_OBJECTIVE' });
  }

  const expectedPrefix = `${worldId}-${levelKey}-`;
  if (!id.startsWith(expectedPrefix) || !OBJECTIVE_IDS.has(id)) {
    throw Object.assign(new Error(
      `Objective ID "${id}" does not belong to world "${worldId}" and level "${level}" in catalogue ${CATALOGUE_REVISION}`
    ), { code: 'OBJECTIVE_SCOPE_MISMATCH' });
  }

  const sqlSuffix = id.slice(expectedPrefix.length);
  const expectedCategory = SQL_SUFFIX_CATEGORIES[sqlSuffix];
  if (!expectedCategory || expectedCategory !== category) {
    throw Object.assign(new Error(
      `Objective category "${category}" does not match ID suffix "${sqlSuffix}" (expected "${expectedCategory || 'known V2 suffix'}")`
    ), { code: 'OBJECTIVE_CATEGORY_MISMATCH' });
  }

  if (!title || (objective.description !== undefined && typeof objective.description !== 'string')) {
    throw Object.assign(new Error('Objective title or description is invalid'), {
      code: 'INVALID_OBJECTIVE'
    });
  }

  // Important : ne pas imposer de mots-clés au titre/description SQL.
  // La migration 006 contient des compétences cohérentes avec leur monde
  // dont le libellé est formulé autour d'une structure grammaticale ou d'un dialogue.
  const logicalSuffix = Object.keys(OBJECTIVE_SUFFIXES).find(
    (key) => OBJECTIVE_SUFFIXES[key].sqlSuffix === sqlSuffix
  );

  return {
    id,
    title,
    category,
    suffix: logicalSuffix,
    sqlSuffix,
    ...(description ? { description } : {})
  };
}

module.exports = {
  CATALOGUE_REVISION,
  WORLD_THEMES,
  LEVEL_KEYS,
  OBJECTIVE_SUFFIXES,
  SUFFIX_CATEGORIES,
  SQL_SUFFIX_CATEGORIES,
  WORLD_IDS,
  OBJECTIVE_IDS,
  objectiveIdFor,
  matchesWorldTheme,
  validateObjective
};
