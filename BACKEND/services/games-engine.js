'use strict';

// Moteur partagé entre l’API et la démonstration autonome.
// La partie privée reste sur le serveur dans l’application intégrée.
const bank = require('../data/games-words.json');
const { pictures, pools } = require('../data/games-pictures');
const levels = ['Starter', 'Explorer', 'Adventurer'];

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function check(condition) {
  if (!condition) throw Object.assign(new Error('Réponse invalide.'), { status: 400, code: 'INVALID_ANSWER' });
}

function pictureRounds(worldId, difficulty) {
  // Piocher dans chaque thème avant de le répéter, notamment au Château.
  const groups = shuffle(pools[worldId]).map(pool => shuffle(pool));
  const rounds = [];
  while (rounds.length < 5) {
    for (const group of groups) {
      if (rounds.length === 5) break;
      const target = group.shift();
      const family = pools[worldId].find(pool => pool.includes(target));
      const other = shuffle(family.filter(n => n !== target)).slice(0, 2);
      const [prompt, fr] = pictures[target][difficulty + 1];
      const options = shuffle([target, ...other]);
      const choices = options.map((image, i) => ({ id: String(i), image, alt: pictures[image][0] }));
      rounds.push({ question: { prompt, choices }, solution: String(options.indexOf(target)), fr });
    }
  }
  return rounds;
}

function wordRound(row, game) {
  if (game === 'mystery') {
    const choices = shuffle(row.choices).map((text, i) => ({ id: String(i), text }));
    const solution = choices.find(c => c.text === row.choices[0]).id;
    return { question: { prompt: row.prompt, choices }, solution, fr: row.fr, hint: row.hint };
  }
  const words = row.en.replace(/[.?!]$/, '').split(/\s+/);
  const tokens = shuffle(words);
  if (tokens.join(' ') === words.join(' ')) tokens.push(tokens.shift());
  const choices = tokens.map((text, i) => ({ id: String(i), text }));
  return { question: { prompt: row.fr, choices, punctuation: row.en.match(/[.?!]$/)?.[0] || '' },
    solution: words, fr: row.en };
}

function createSession({ worldId, level, game }) {
  const difficulty = levels.indexOf(level);
  check(Object.hasOwn(pools, worldId) && difficulty >= 0 &&
    ['pairs', 'mystery', 'sentence', 'picture'].includes(game));
  const set = bank[worldId][level];
  const s = { worldId, level, game, step: 0, progress: 0, tries: 0, perfect: 0,
    matched: [], feedback: null, total: 5 };
  if (game === 'pairs') {
    s.total = difficulty === 0 ? 3 : 4;
    const selected = shuffle(set.pairs).slice(0, s.total);
    const cards = shuffle(selected.flatMap(([en, fr], pair) =>
      [{ text: en, lang: 'en', pair }, { text: fr, lang: 'fr', pair }]));
    s.pairs = cards.map(c => c.pair);
    s.board = cards.map(({ text, lang }, i) => ({ id: String(i), text, lang }));
  } else if (game === 'picture') {
    s.rounds = pictureRounds(worldId, difficulty);
  } else {
    s.rounds = shuffle(set[game]).slice(0, s.total).map(row => wordRound(row, game));
  }
  return s;
}

function rating(s) {
  if (s.game === 'pairs') return s.step <= 2 * s.total ? 3 : s.step <= 3 * s.total ? 2 : 1;
  return s.perfect === s.total ? 3 : s.perfect >= 3 ? 2 : 1;
}

function view(s) {
  const { worldId, level, game, progress, total, step, feedback } = s;
  const done = progress === total;
  let question = null;
  if (!done) {
    question = game === 'pairs' ? { choices: s.board, matched: [...s.matched] } : s.rounds[progress].question;
  }
  return { worldId, level, game, progress, total, step, done, question, feedback,
    ...(done ? { stars: rating(s), firstTry: game === 'pairs' ? null : s.perfect } : {}) };
}

function validIds(answer, choices, size) {
  check(Array.isArray(answer) && answer.length === size && new Set(answer).size === size &&
    answer.every(id => choices.some(c => c.id === id)));
}

function submit(s, answer) {
  check(s.progress < s.total);
  let correct, detail;
  if (s.game === 'pairs') {
    validIds(answer, s.board, 2);
    check(answer.every(id => !s.matched.includes(id)));
    const [a, b] = answer;
    correct = s.pairs[a] === s.pairs[b];
    if (correct) {
      s.matched.push(a, b);
      const [en, fr] = s.board[a].lang === 'en' ? [a, b] : [b, a];
      detail = s.board[en].text + ' · ' + s.board[fr].text;
    } else {
      detail = 'Mémorise ces cartes et essaie encore !';
    }
  } else {
    const { question, solution, fr, hint } = s.rounds[s.progress];
    if (s.game === 'sentence') {
      validIds(answer, question.choices, solution.length);
      // Deux jetons identiques sont interchangeables.
      const wrong = answer.findIndex((id, i) => question.choices[id].text !== solution[i]);
      correct = wrong === -1;
      detail = correct ? fr : 'À la place ' + (wrong + 1) + ', essaie « ' + solution[wrong] + ' ».';
    } else {
      check(question.choices.some(c => c.id === answer));
      correct = solution === answer;
      detail = correct ? fr : (hint || (s.tries ? 'Cherche « ' + fr + ' ».' : 'Regarde bien les images et réessaie !'));
    }
  }
  s.step++;
  s.feedback = { correct, detail };
  if (correct) {
    if (s.tries === 0) s.perfect++;
    s.progress++;
    s.tries = 0;
  } else s.tries++;
  return view(s);
}

module.exports = { createSession, view, submit };
