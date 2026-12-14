'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSession, view, submit } = require('../services/games-engine');
const { WORLD_IDS, LEVEL_KEYS } = require('../data/objective-catalog');
const bank = require('../data/games-words.json');
const { pools, pictures } = require('../data/games-pictures');

const levels = Object.keys(LEVEL_KEYS);
const games = ['pairs', 'mystery', 'sentence', 'picture'];
const start = game => createSession({ worldId: 'prairie-soleil', level: 'Starter', game });
const invalid = { code: 'INVALID_ANSWER', status: 400 };

function distinct(list) {
    assert.equal(new Set(list).size, list.length);
}

test('jeux : catalogue complet, cartes distinctes, un trou par question et difficulté croissante', () => {
    assert.deepEqual(new Set(Object.keys(bank)), new Set(WORLD_IDS));
    assert.deepEqual(new Set(Object.keys(pools)), new Set(WORLD_IDS));
    assert.equal(pictures.length, 20); // Grille de 5 × 4 dans pictures.webp.
    for (const id of WORLD_IDS) {
        assert.deepEqual(new Set(Object.keys(bank[id])), new Set(levels));
        distinct(pools[id].flat());
        for (const group of pools[id]) {
            assert.ok(group.length >= Math.max(3, Math.ceil(5 / pools[id].length)));
            for (const n of group) {
                const [alt, ...prompts] = pictures[n];
                assert.ok(alt.trim());
                assert.equal(prompts.length, levels.length);
                for (const [en, fr] of prompts) assert.ok(en.trim() && fr.trim());
            }
        }
        for (const [i, level] of levels.entries()) {
            const { pairs, mystery, sentence } = bank[id][level];
            assert.ok(pairs.length >= 4 && mystery.length >= 5 && sentence.length >= 5);
            for (const [en, fr] of pairs) assert.ok(en.trim() && fr.trim());
            for (const side of [0, 1]) distinct(pairs.map(pair => pair[side]));
            distinct(pools[id].flat().map(n => pictures[n][i + 1][0]));
            distinct(mystery.map(row => row.prompt));
            for (const { choices, prompt, hint, fr } of mystery) {
                assert.ok(fr.trim() && hint.trim());
                assert.equal(prompt.split('___').length, 2);
                assert.equal(choices.length, 3);
                assert.ok(choices.every(text => text.trim()));
                distinct(choices);
            }
            distinct(sentence.map(row => row.fr));
            for (const { en, fr } of sentence) {
                const [min, max] = [[3, 4], [5, 7], [7, 10]][i];
                const count = en.split(/\s+/).length;
                assert.ok(fr.trim() && count >= min && count <= max, en);
                assert.match(en, /[.?!]$/);
            }
        }
    }
});

// Résoudre à partir de l’écran et du catalogue, sans consulter les solutions privées du moteur.
function solve({ game, worldId, level, question }) {
    const { choices, prompt, matched, punctuation } = question;
    const data = bank[worldId][level];
    if (game === 'pairs') {
        const en = choices.find(c => c.lang === 'en' && !matched.includes(c.id));
        const translation = data.pairs.find(pair => pair[0] === en.text)[1];
        const fr = choices.find(c => c.lang === 'fr' && c.text === translation);
        return [fr.id, en.id];
    }
    if (game === 'mystery') {
        const row = data.mystery.find(r => r.prompt === prompt);
        assert.deepEqual(choices.map(c => c.text).sort(), [...row.choices].sort());
        return choices.find(c => c.text === row.choices[0]).id;
    }
    if (game === 'sentence') {
        const text = data.sentence.find(row => row.fr === prompt).en;
        assert.equal(punctuation, text.at(-1));
        assert.notEqual(choices.map(c => c.text).join(' ') + punctuation, text);
        const unused = [...choices];
        return text.slice(0, -1).split(/\s+/).map(word => {
            const index = unused.findIndex(c => c.text === word);
            assert.ok(index >= 0, word);
            return unused.splice(index, 1)[0].id;
        });
    }
    const group = pools[worldId].find(g => g.includes(choices[0].image));
    assert.equal(choices.length, 3);
    distinct(choices.map(c => c.image));
    for (const c of choices) {
        assert.ok(group.includes(c.image));
        assert.equal(c.alt, pictures[c.image][0]);
    }
    const matching = choices.filter(c => pictures[c.image][levels.indexOf(level) + 1][0] === prompt);
    assert.equal(matching.length, 1);
    return matching[0].id;
}

for (const worldId of WORLD_IDS) for (const level of levels) for (const game of games) {
    test('partie complète / ' + [worldId, level, game].join(' / '), () => {
        const session = createSession({ worldId, level, game });
        let state = view(session);
        const total = game === 'pairs' ? (level === 'Starter' ? 3 : 4) : 5;
        assert.equal(state.total, total);
        assert.equal(state.feedback, null);
        const prompts = [];
        const families = new Set();
        for (let i = 0; i < total; i++) {
            const { question } = state;
            assert.equal(state.done, false);
            assert.equal(state.step, i);
            assert.equal(state.progress, i);
            assert.equal(state.stars, undefined);
            assert.equal(state.worldId, worldId);
            assert.equal(state.level, level);
            assert.equal(state.game, game);
            assert.doesNotMatch(JSON.stringify(state), /"(solution|rounds|pair|pairs|hint)"\s*:/);
            distinct(question.choices.map(c => c.id));
            if (game === 'pairs') {
                assert.equal(question.choices.length, total * 2);
                assert.equal(question.matched.length, i * 2);
            } else {
                prompts.push(question.prompt);
            }
            if (game === 'picture') {
                families.add(pools[worldId].findIndex(g => g.includes(question.choices[0].image)));
            }
            state = submit(session, solve(state));
            assert.equal(state.feedback.correct, true);
            assert.ok(state.feedback.detail.trim());
            assert.deepEqual(state, view(session));
        }
        distinct(prompts);
        if (game === 'picture') assert.equal(families.size, pools[worldId].length);
        assert.equal(state.done, true);
        assert.equal(state.progress, total);
        assert.equal(state.question, null);
        assert.equal(state.stars, 3);
        assert.equal(state.firstTry, game === 'pairs' ? null : total);
        assert.throws(() => submit(session, '0'), invalid);
        assert.deepEqual(view(session), state);
    });
}

test('jeux : identifiants absents, invalides ou dupliqués sans effet sur le score', () => {
    for (const options of [{ worldId: '__proto__' }, { level: 'A3' }, { game: 'voice' }]) {
        assert.throws(() => createSession({ worldId: 'prairie-soleil', level: 'Starter', game: 'pairs', ...options }), invalid);
    }
    for (const game of games) {
        const session = start(game);
        const before = structuredClone(session);
        const bad = [undefined, null, {}, [], 0, '-1', '00', '__proto__', ['0']];
        if (game === 'pairs' || game === 'sentence') {
            const correct = solve(view(session));
            bad.push(correct[0], correct.slice(1), [...correct, '0'],
                ['x', ...correct.slice(1)], [correct[1], ...correct.slice(1)]);
        }
        for (const answer of bad) {
            assert.throws(() => submit(session, answer), invalid);
            assert.deepEqual(session, before);
        }
    }
});

test('paires : une erreur ne retourne aucune paire et une paire ne compte jamais deux fois', () => {
    const session = start('pairs');
    const first = view(session);
    const [a, b] = solve(first);
    const c = first.question.choices.find(card => ![a, b].includes(card.id)).id;
    const wrong = submit(session, [a, c]);
    assert.equal(wrong.feedback.correct, false);
    assert.equal(wrong.progress, 0);
    assert.deepEqual(wrong.question.matched, []);
    const next = submit(session, [a, b]);
    assert.deepEqual(next.question.matched, [a, b]);
    assert.throws(() => submit(session, [b, a]), invalid);
    assert.throws(() => submit(session, [c, a]), invalid);
    assert.deepEqual(view(session), next);
});

test('indices : réessayer la même question puis terminer avec les étoiles du premier essai', () => {
    for (const game of ['picture', 'mystery', 'sentence']) {
        const session = start(game);
        const first = view(session);
        const { choices, prompt } = first.question;
        const answer = solve(first);
        const wrong = game === 'sentence'
            ? [answer[1], answer[0], ...answer.slice(2)]
            : choices.find(c => c.id !== answer).id;
        const retry = submit(session, wrong);
        assert.equal(retry.feedback.correct, false);
        assert.equal(retry.progress, 0);
        assert.equal(retry.step, 1);
        assert.deepEqual(retry.question, first.question);
        if (game === 'picture') {
            const target = choices.find(c => c.id === answer).image;
            const again = submit(session, wrong);
            assert.notEqual(retry.feedback.detail, again.feedback.detail);
            assert.ok(again.feedback.detail.includes(pictures[target][1][1]));
        } else if (game === 'mystery') {
            const row = bank[first.worldId].Starter.mystery.find(r => r.prompt === prompt);
            assert.equal(retry.feedback.detail, row.hint);
        } else {
            assert.ok(retry.feedback.detail.includes(choices.find(c => c.id === answer[0]).text));
        }
        let result = submit(session, answer);
        assert.equal(result.progress, 1);
        for (let i = 1; i < first.total; i++) result = submit(session, solve(result));
        assert.equal(result.firstTry, 4);
        assert.equal(result.stars, 2);
    }
});

test('phrase : les deux occurrences d’un mot sont interchangeables, chacune une seule fois', () => {
    const session = start('sentence');
    // Exemple contenant deux « the », indépendant des phrases tirées au hasard.
    session.rounds[0] = {
        question: { choices: ['cat', 'dog', 'the', 'the', 'and'].map((text, i) => ({ id: String(i), text })) },
        solution: ['the', 'cat', 'and', 'the', 'dog'],
        fr: 'the cat and the dog'
    };
    assert.throws(() => submit(session, ['2', '0', '4', '2', '1']), invalid);
    assert.equal(submit(session, ['3', '0', '4', '2', '1']).feedback.correct, true);
});

test('rejouer : nouveau tirage indépendant, sans altérer le catalogue ni la partie en cours', t => {
    const original = structuredClone({ bank, pictures, pools });
    const random = t.mock.method(Math, 'random', () => 0);
    for (const game of games) {
        random.mock.mockImplementation(() => 0);
        const session = start(game);
        const first = view(session);
        const after = submit(session, solve(first));
        random.mock.mockImplementation(() => 0.999);
        const replay = view(start(game));
        assert.notDeepEqual(replay.question, first.question);
        assert.equal(replay.progress, 0);
        assert.equal(replay.step, 0);
        assert.equal(replay.feedback, null);
        assert.deepEqual(view(session), after);
    }
    assert.deepEqual({ bank, pictures, pools }, original);
});
