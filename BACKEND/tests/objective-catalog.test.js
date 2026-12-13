'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../data/objective-catalog');

const WORLDS = [
  'prairie-soleil',
  'cascade-cristal',
  'sommets-etoiles',
  'chateau-nuages'
];
const LEVELS = ['Starter', 'Explorer', 'Adventurer'];

test('catalogue V2 exposes and validates all 72 migration 006 objective IDs', () => {
  const ids = [];
  for (const worldId of WORLDS) {
    for (const level of LEVELS) {
      for (const [suffix, category] of Object.entries(catalog.SUFFIX_CATEGORIES)) {
        const id = catalog.objectiveIdFor(worldId, level, suffix);
        ids.push(id);
        assert.ok(id.endsWith('-rev2'), id);
        assert.ok(catalog.OBJECTIVE_IDS.has(id), id);
        const validated = catalog.validateObjective({
          id,
          title: 'Compétence pédagogique V2',
          category,
          description: 'Description pédagogique vérifiée dans le catalogue MySQL.'
        }, worldId, level);
        assert.equal(validated.id, id);
        assert.equal(validated.category, category);
        assert.equal(validated.suffix, suffix);
      }
    }
  }

  assert.equal(ids.length, 72);
  assert.equal(new Set(ids).size, 72);
  assert.equal(catalog.OBJECTIVE_IDS.size, 72);
});

test('accepts migrated objectives whose wording has no literal world keyword', () => {
  const objectives = [
    ['prairie-soleil-starter-g2-rev2', 'prairie-soleil', 'Starter', 'Exprimer une capacité avec can', 'Grammar', 'Choisir can ou cannot dans des phrases simples comme A bird can fly.'],
    ['prairie-soleil-explorer-g1-rev2', 'prairie-soleil', 'Explorer', 'Décrire les habitudes au présent simple', 'Grammar', 'Choisir la base verbale ou la troisième personne en -s/-es/-ies : rabbits eat, a rabbit eats, a bird flies.'],
    ['prairie-soleil-adventurer-v2-rev2', 'prairie-soleil', 'Adventurer', 'Décrire les comportements et la protection', 'Vocabulary', 'Employer feed, migrate, hide, protect et danger en contexte.'],
    ['cascade-cristal-explorer-g2-rev2', 'cascade-cristal', 'Explorer', 'Choisir un vêtement avec should', 'Grammar', 'Compléter une recommandation simple : You should wear a coat.'],
    ['cascade-cristal-adventurer-r1-rev2', 'cascade-cristal', 'Adventurer', 'Lire et comparer deux prévisions', 'Reading', 'Comparer deux jours ou lieux et justifier un choix à partir du texte.'],
    ['sommets-etoiles-explorer-v2-rev2', 'sommets-etoiles', 'Explorer', 'Exprimer un besoin ou demander de l’aide', 'Vocabulary', 'Comprendre I need help, Can you help me? et I don’t understand.'],
    ['sommets-etoiles-explorer-g2-rev2', 'sommets-etoiles', 'Explorer', 'Formuler une demande polie', 'Grammar', 'Choisir can ou could dans une demande courte et une réponse adaptée.'],
    ['sommets-etoiles-adventurer-g2-rev2', 'sommets-etoiles', 'Adventurer', 'Proposer une solution avec should ou could', 'Grammar', 'Choisir une suggestion bienveillante adaptée à une situation fictive.'],
    ['sommets-etoiles-adventurer-s1-rev2', 'sommets-etoiles', 'Adventurer', 'Jouer un dialogue de soutien', 'Speaking', 'Décrire une situation fictive, écouter une réponse et proposer une solution polie.'],
    ['chateau-nuages-starter-g2-rev2', 'chateau-nuages', 'Starter', 'Réviser can et les questions simples', 'Grammar', 'Compléter des phrases de capacité et des questions comme How are you?'],
    ['chateau-nuages-explorer-g1-rev2', 'chateau-nuages', 'Explorer', 'Réviser présent simple et présent continu', 'Grammar', 'Distinguer une habitude d’une action en cours dans des phrases accessibles.'],
    ['chateau-nuages-explorer-g2-rev2', 'chateau-nuages', 'Explorer', 'Réviser because et les recommandations', 'Grammar', 'Choisir une justification ou une recommandation avec because, should ou can.'],
    ['chateau-nuages-adventurer-g1-rev2', 'chateau-nuages', 'Adventurer', 'Réviser le passé et les projets', 'Grammar', 'Choisir le prétérit simple ou going to selon les repères temporels.'],
    ['chateau-nuages-adventurer-g2-rev2', 'chateau-nuages', 'Adventurer', 'Réviser comparatifs et connecteurs', 'Grammar', 'Compléter une comparaison ou relier des idées avec because, so et but.'],
    ['chateau-nuages-adventurer-r1-rev2', 'chateau-nuages', 'Adventurer', 'Comprendre un récit de synthèse', 'Reading', 'Identifier le déroulement, les causes et les conséquences dans un récit de six à dix phrases.']
  ];

  assert.equal(objectives.length, 15);
  for (const [id, worldId, level, title, category, description] of objectives) {
    assert.doesNotThrow(() => catalog.validateObjective({
      id, title, category, description
    }, worldId, level), id);
  }
});

test('rejects legacy IDs and rejects categories inconsistent with the V2 suffix', () => {
  assert.throws(() => catalog.validateObjective({
    id: 'prairie-soleil-explorer-g1',
    title: 'Présent simple',
    category: 'Grammar'
  }, 'prairie-soleil', 'Explorer'), { code: 'OBJECTIVE_SCOPE_MISMATCH' });

  assert.throws(() => catalog.validateObjective({
    id: 'prairie-soleil-explorer-g1-rev2',
    title: 'Présent simple',
    category: 'Vocabulary'
  }, 'prairie-soleil', 'Explorer'), { code: 'OBJECTIVE_CATEGORY_MISMATCH' });

  assert.equal(
    catalog.objectiveIdFor('prairie-soleil', 'Explorer', 'g1'),
    'prairie-soleil-explorer-g1-rev2'
  );
  assert.equal(
    catalog.objectiveIdFor('prairie-soleil', 'Explorer', 'g1-rev2'),
    'prairie-soleil-explorer-g1-rev2'
  );
});

test('world-topic matching accepts catalogue wording and rejects unrelated themes', () => {
  assert.equal(catalog.matchesWorldTheme('Weather forecast, rain and clothing', 'cascade-cristal'), true);
  assert.equal(catalog.matchesWorldTheme('Polite dialogue and asking for help', 'sommets-etoiles'), true);
  assert.equal(catalog.matchesWorldTheme('Animals, habitats and wildlife', 'prairie-soleil'), true);
  assert.equal(catalog.matchesWorldTheme('Reading, grammar and revision', 'chateau-nuages'), true);
  assert.equal(catalog.matchesWorldTheme('Weather forecast', 'prairie-soleil'), false);
});

test('all 72 SQL rows in migration 006 are accepted with their real category and scope', () => {
  const migrationPath = path.join(__dirname, '../database/migrations/006_pedagogical_catalogue_rev2.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  const rowPattern = /\('([^']*)','([^']*)','([^']*)','([^']*)','([^']*)','([^']*)',([01]),([01])\)/g;
  const rows = [...sql.matchAll(rowPattern)].map((match) => ({
    id: match[1],
    worldId: match[2],
    level: match[3],
    title: match[4],
    category: match[5],
    description: match[6],
    required: Number(match[7]),
    active: Number(match[8])
  }));

  assert.equal(rows.length, 72, 'migration 006 must define exactly 72 new objectives');
  assert.equal(new Set(rows.map((row) => row.id)).size, 72, 'SQL objective IDs must be unique');

  const checkedIds = new Set();
  for (const row of rows) {
    const match = row.id.match(/-(v1|v2|g1|g2|r1|s1)-rev2$/);
    assert.ok(match, 'ID must use a known rev2 SQL suffix: ' + row.id);
    assert.equal(
      catalog.objectiveIdFor(row.worldId, row.level, match[1]),
      row.id,
      'objectiveIdFor must reproduce the exact SQL ID'
    );
    assert.equal(row.active, 1, row.id + ' must be active after migration 006');
    const validated = catalog.validateObjective(row, row.worldId, row.level);
    assert.equal(validated.id, row.id);
    assert.equal(validated.category, row.category);
    checkedIds.add(validated.id);
  }

  assert.equal(checkedIds.size, 72);
  assert.deepEqual([...checkedIds].sort(), [...catalog.OBJECTIVE_IDS].sort());

  const deactivationBlock = sql.split('UPDATE world_objectives SET active=0 WHERE id IN (')[1]?.split(');')[0];
  assert.ok(deactivationBlock, 'migration must deactivate legacy IDs');
  const legacyIds = [...deactivationBlock.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.equal(legacyIds.length, 72, 'all 72 legacy IDs must be deactivated');
});
