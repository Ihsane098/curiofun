/* CurioFun · Mini-jeux. L'interface reçoit uniquement l'état public du moteur. */
(() => {
  'use strict';

  const worlds = [
    ['prairie-soleil', 'Forêt Verte', 'Animaux et nature', 'foret-verte'],
    ['cascade-cristal', 'Cascade Bleue', 'Couleurs et météo', 'cascade-bleue'],
    ['sommets-etoiles', 'Sommets Étoilés', 'Émotions et expressions', 'sommets-etoiles'],
    ['chateau-nuages', 'Château Soleil', 'Révision des trois mondes', 'chateau-soleil']
  ];
  const levels = { Starter: 'A1', Explorer: 'A1+', Adventurer: 'A2' };
  const games = {
    pairs: ['Paires magiques', 'Retrouve les paires de mots en anglais et en français.', 'Retourne deux cartes pour associer un mot à sa traduction.'],
    mystery: ['Mot mystère', 'Trouve le mot qui manque dans la phrase.', 'Choisis le mot qui complète la phrase.'],
    sentence: ['Phrase enchantée', 'Remets les mots dans le bon ordre.', 'Touche les mots pour écrire la phrase en anglais.'],
    picture: ['Trouve l’image', 'Lis le mot ou la phrase et choisis la bonne image.', 'Touche l’image qui correspond au texte en anglais.']
  };

  const escape = text => String(text).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  const icons = {
    map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15"/>',
    game:'<path d="M8 5h8c3 0 4 2.5 5 7l1 5a3 3 0 0 1-5 2l-3-3h-4l-3 3a3 3 0 0 1-5-2l1-5c1-4.5 2-7 5-7Z"/><path d="M6 10h4m-2-2v4m7-2h.1m2.8-2h.1"/>',
    cup:'<path d="M6 3h12v6a6 6 0 1 1-12 0zM6 5H2v2a5 5 0 0 0 5 5m11-7h4v2a5 5 0 0 1-5 5m-5 3v5m-4 1h8"/>',
    speaker:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
    muted:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    chevron:'<path d="m6 9 6 6 6-6" stroke-width="3"/>',
    level:'<g fill="currentColor" stroke="none"><rect x="2" y="12" width="5" height="9" rx="2"/><rect x="9.5" y="7" width="5" height="14" rx="2"/><rect x="17" y="2" width="5" height="19" rx="2"/></g>',
    play:'<path fill="currentColor" d="M6 5.2q0-3.5 3-1.8l11 6.7q3 1.9 0 3.8L9 20.6q-3 1.7-3-1.8z"/>',
    star:'<path d="M10.2 3a2 2 0 0 1 3.6 0l2.2 4.4 4.9.8a1.9 1.9 0 0 1 1 3.2l-3.5 3.5.8 4.9a1.9 1.9 0 0 1-2.8 2L12 19.5l-4.4 2.3a1.9 1.9 0 0 1-2.8-2l.8-4.9-3.5-3.5a1.9 1.9 0 0 1 1-3.2L8 7.4z" fill="currentColor" stroke-width="1.3"/>',
    back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
    next:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
    restart:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
    heart:'<path fill="currentColor" stroke="none" d="M12 22C-9 9 6-3 12 6c6-9 21 3 0 16"/>'
  };
  const icon = name => '<svg class="icon i-' + name + '" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
  const brand = `<svg class="logo" aria-hidden="true" viewBox="0 0 62 54">
    <defs><linearGradient id="gp" x2=".5" y2="1"><stop stop-color="#a783ff"/><stop offset="1" stop-color="#6430e5"/></linearGradient></defs>
    <g transform="rotate(-13 28 28)"><path d="M18 12h19c10 0 12 10 15 25 2 12-8 16-14 8l-5-6H22l-6 6c-6 8-16 4-13-9 2-14 5-24 15-24Z" fill="#462baf"/>
    <path d="M18 9h19c10 0 12 10 15 25 2 12-8 16-14 8l-5-6H22l-6 6C9 50 0 46 3 33 5 19 8 9 18 9Z" fill="url(#gp)"/>
    <path stroke="#fff" stroke-linecap="round" stroke-width="4.7" d="M11 24h12m-6-6v12"/>
    <circle cx="35" cy="26" r="3.45" fill="#ffcb39"/><circle cx="42" cy="19" r="3.45" fill="#93ffdc"/></g>
    <path d="M53 0Q54 8 61 9Q54 10 53 18Q52 10 45 9Q52 8 53 0" fill="#ffaf16"/></svg>Curio<span>Fun</span>`;
  const sparkle = `<svg aria-hidden="true" class="spark" viewBox="0 0 57 60"><path d="M19 7Q21 26 36 28Q21 30 19 49Q16 30 2 28Q16 26 19 7Z" fill="#ffbe17" stroke="#fff" stroke-width="3"/><path d="M41 1q2 10 10 11-8 2-10 12-2-10-10-12 8-1 10-11Z" fill="#ffdf47" stroke="#fff" stroke-width="2"/><path d="M43 35q1 10 10 12-9 1-10 11-2-10-10-11 8-2 10-12Z" fill="#ff9e17" stroke="#fff" stroke-width="2"/></svg>`;

  function mount(host, options) {
    const shadow = host.shadowRoot || host.attachShadow({ mode:'open' });
    const asset = name => options.assets?.[name] || './assets/' + name;
    const illustration = world => asset('backgrounds/' + world[3] + '.webp');
    const lumi = '<img class="lumi" alt="Lumi" src="' + asset('games/lumi.webp') + '">';
    shadow.innerHTML = (options.style ? '<style>' + options.style + '</style>' :
      '<link rel="stylesheet" href="./games.css">') +
      '<div class="games"><header></header><main></main><dialog aria-labelledby="popup-title"></dialog></div>';
    const el = sel => shadow.querySelector(sel);
    const main = el('main'), dialog = el('dialog');
    let level = Object.hasOwn(levels, options.level) ? options.level : 'Starter';
    let world = worlds.find(w => w[0] === options.worldId) || worlds[0];
    const demo = Boolean(options.demo);
    let sound = true, page = 'home', tick = 0, busy = false, timer = 0;
    let state, activeGame, selected = [], lastWrong = null, completed = null;
    const local = demo ? 'curiofun.demo.games.v1' : 'curiofun.games.v1.' + options.userId;
    const store = () => demo ? localStorage : sessionStorage;
    let records = {};
    try {
      const saved = JSON.parse(store().getItem(local) || '{}');
      if (saved.records && typeof saved.records === 'object' && !Array.isArray(saved.records)) records = saved.records;
      sound = saved.sound !== false;
    } catch { /* Le stockage est facultatif. */ }
    function save() {
      try { store().setItem(local, JSON.stringify({ sound, records })); } catch { /* navigation privée */ }
    }
    const cue = id => { if (sound) window.playCue?.(id); };
    const score = (game, w = world) => {
      const n = records[[w[0],level,game].join('/')];
      return [1,2,3].includes(n) ? n : 0;
    };
    function stars(n) {
      return '<span class="stars" role="img" aria-label="' + n + ' étoiles sur 3">' +
        [1,2,3].map(i => '<span class="' + (n >= i ? 'lit' : '') + '">' + icon('star') + '</span>').join('') + '</span>';
    }
    function stop() {
      clearTimeout(timer);
      tick++;
      busy = false;
      if (dialog.open) dialog.close();
    }
    function title(text) {
      return '<div class="heading">' + sparkle + '<h1 tabindex="-1">' + text + '</h1>' + sparkle + '</div>';
    }
    function nav() {
      const audioText = sound ? 'Couper les sons' : 'Activer les sons';
      const item = (act, graphic, label) => '<button data-act="' + act + '" aria-label="' + label + '" class="nav-item ' +
        (page === act ? 'active' : '') + '">' + icon(graphic) + '<span>' + label + '</span></button>';
      el('header').innerHTML = `<div class="bar">
        <button class="brand" data-act="home" aria-label="CurioFun, accueil des jeux">${brand}</button>
        <nav aria-label="Menu des jeux">
          ${demo ? item('worlds','map','Mondes') : item('exit','back','Missions')}
          ${item('home','game','Jeux')}${item('rewards','cup','Mes étoiles')}
        </nav>
        <div class="user-tools">
          ${options.downloads ? '<button class="tool" data-act="download" aria-label="Télécharger le prototype et le code" title="Télécharger le prototype et le code">' + icon('download') + '</button>' : ''}
          <button class="tool" data-act="sound" title="${audioText}" aria-label="${audioText}">${icon(sound?'speaker':'muted')}</button>
          <span class="profile"><img src="${asset('avatars/' + options.avatar)}" alt=""><span>${escape(options.name)}</span></span>
        </div>
      </div>`;
    }
    function changePage(name) {
      page = name;
      nav();
      window.scrollTo(0,0);
      main.className = name;
    }
    function selectors() {
      return `<div class="filters">
        <button data-act="worlds" class="filter" aria-haspopup="dialog"><img alt="" src="${illustration(world)}">${world[1]}${icon('chevron')}</button>
        <button data-act="levels" class="filter" aria-haspopup="dialog">${icon('level')}<span>${level} <b>· ${levels[level]}</b></span>${icon('chevron')}</button>
      </div>`;
    }
    function menu() {
      stop();
      changePage('home');
      state = completed = null;
      main.innerHTML = `<section class="welcome">${title('Les mini-jeux')}${selectors()}</section>
        <section class="grid" aria-label="Choisis un mini-jeu">${Object.entries(games).map(([key, [name, desc]]) =>
          `<button class="tile ${key}" data-act="start" data-key="${key}" aria-label="Jouer à ${name}">
            <span class="art"><span class="scene"></span>${score(key) ? stars(score(key)) : ''}</span>
            <span class="tile-text"><strong>${name}</strong><span class="desc">${desc}</span>
            <span class="cta">${icon('play')}Jouer</span></span>
          </button>`).join('')}</section>
        <div class="guide">${lumi}<div class="speech">Choisis ton jeu et gagne des étoiles ! ${icon('star')}</div></div>`;
    }
    function popup(label, content) {
      dialog.innerHTML = `<div class="popup"><button class="tool x" aria-label="Fermer" data-act="close">${icon('close')}</button>
        <h2 id="popup-title">${escape(label)}</h2>${content}</div>`;
      dialog.showModal();
    }
    function chooseWorld() {
      popup('Choisis ton monde', '<div class="list">' + worlds.map((w,i) => {
        const locked = !options.openWorlds.includes(w[0]);
        return `<button class="option ${w === world ? 'chosen' : ''}" data-act="world" data-key="${i}" ${locked?'disabled':''}>
          <img src="${illustration(w)}" alt=""><span>${w[1]}<small>${locked ? 'Monde verrouillé' : w[2]}</small></span>
          ${locked ? icon('lock') : w === world ? icon('check') : icon('next')}</button>`;
      }).join('') + '</div>');
    }
    function chooseLevel() {
      const names = ['Des mots et des phrases courtes','Des expressions et des phrases plus longues','Des descriptions et des comparaisons'];
      popup(demo ? 'Choisis ton niveau' : 'Ton niveau', (demo ? '' :
        '<p>Ton test de niveau détermine les jeux que Lumi te propose.</p>') +
        '<div class="list">' + Object.entries(levels).map(([key, rank],i) =>
          `<button class="option ${key === level ? 'chosen' : ''}" data-act="level" data-key="${key}" ${demo?'':'disabled'}>
          <span class="rank">${rank}</span><span>${key}<small>${names[i]}</small></span>${key === level ? icon('check') : ''}</button>`
        ).join('') + '</div>');
    }
    function rewards() {
      const total = worlds.flatMap(w => Object.keys(games).map(g => score(g,w))).reduce((a,b) => a + b,0);
      popup('Mes étoiles', `<p>${level} · ${total} / 48 étoiles de jeu</p>
        <div class="list">${worlds.map(w => {
          const n = Object.keys(games).reduce((sum,key) => sum + score(key,w),0);
          return `<div class="option"><img src="${illustration(w)}" alt=""><span>${w[1]}<small>${n} / 12 étoiles</small></span>${icon('star')}</div>`;
        }).join('')}</div><p>Termine une partie pour gagner une étoile. Réussis du premier coup ou trouve les paires en peu de tours pour en gagner jusqu’à trois !</p>
        <p class="note">Ton meilleur résultat par jeu compte. Ces étoiles restent ${demo ? 'sur cet appareil' : 'dans cet onglet'} et ne changent pas tes résultats de cours.</p>`);
    }
    function download() {
      popup('Télécharger', `<div class="list">
        <a class="option" href="./CurioFun-Jeux.html" download>${icon('game')}<span>Prototype jouable<small>Fichier HTML à ouvrir hors connexion</small></span>${icon('download')}</a>
        <a class="option" href="./CurioFun-Code.zip" download>${icon('download')}<span>Code source et guide<small>Frontend, API Node.js et tests · ZIP</small></span>${icon('download')}</a>
        <a class="option" href="./CurioFun-Visuels.zip" download>${icon('star')}<span>Illustrations des jeux<small>Cartes, images, décor et Lumi · ZIP</small></span>${icon('download')}</a>
      </div>`);
    }

    function problem(error) {
      if (error.status === 401 && !demo) return;
      busy = false;
      popup('Petite pause', '<p>' + escape(error.message || 'La partie a été interrompue.') +
        '</p><div class="actions"><button class="minor" data-act="home">Les jeux</button>' +
        '<button class="cta" data-act="start" data-key="' + activeGame + '">Recommencer</button></div>');
      dialog.dataset.interrupted = 'true';
    }
    async function start(game) {
      stop();
      const token = tick;
      activeGame = game;
      busy = true;
      state = completed = lastWrong = null;
      selected = [];
      changePage('play');
      main.innerHTML = '<div role="status" class="loader">' + lumi + 'Lumi prépare le jeu…</div>';
      cue('start');
      try {
        const result = await options.api.start({ game, worldId: world[0], ...(demo ? {level} : {}) });
        if (tick !== token) return;
        level = result.level;
        state = result;
        busy = false;
        renderGame('h1');
      } catch (err) { if (tick === token) problem(err); }
    }
    function choiceClass(id) {
      return selected.includes(id) ? completed ? 'correct' : lastWrong ? 'wrong' : 'picked' : '';
    }
    function memory(q) {
      return `<div class="board b${q.choices.length}">${q.choices.map((c, i) => {
        const matched = q.matched.includes(c.id);
        const visible = matched || selected.includes(c.id);
        const flip = visible && !matched && selected.at(-1) === c.id;
        return `<button class="memory ${flip ? 'turn' : ''} ${visible?'shown':''} ${matched?'correct':choiceClass(c.id)}" data-act="choice" data-key="${c.id}"
          aria-label="${visible ? escape(c.text) : 'Carte ' + (i+1)}" ${matched ? 'disabled' : ''}>
          <span class="flip"><span class="back">${icon('star')}</span>
          <span class="face" lang="${c.lang}">${escape(c.text)}</span></span></button>`;
      }).join('')}</div>`;
    }
    function sentence(q) {
      const token = (id, remove) => `<button class="token" data-act="${remove ? 'remove':'choice'}" data-key="${id}" lang="en">${escape(q.choices[id].text)}</button>`;
      return `<h2 class="prompt">${escape(q.prompt)}</h2>
        <div class="answer-line ${lastWrong?'wrong':''} ${completed?'correct':''}">${selected.length ?
          selected.map(id => token(id, true)).join('') + (selected.length === q.choices.length ? q.punctuation : '') :
          '<span>Ta phrase ici</span>'}</div>
        <div class="tokens">${q.choices.map(c => selected.includes(c.id) ? '' : token(c.id, false)).join('')}</div>
        ${completed?'':`<div class="actions"><button data-act="clear" class="minor" ${selected.length?'':'disabled'}>${icon('restart')}Effacer</button>
        <button data-act="check" class="cta" ${selected.length === q.choices.length?'':'disabled'}>${icon('check')}Vérifier</button></div>`}`;
    }
    function question(q) {
      if (activeGame === 'pairs') return memory(q);
      if (activeGame === 'sentence') return sentence(q);
      const art = activeGame === 'picture';
      const blank = !art && completed
        ? '<span class="filled">' + escape(q.choices.find(c => c.id === selected[0]).text) + '</span>'
        : '<span class="blank" aria-label="mot manquant">…</span>';
      const prompt = escape(q.prompt).replace('___', blank);
      return `<h2 class="prompt" lang="en">${prompt}</h2>
        <div class="choices">${q.choices.map(c =>
          `<button class="choice ${choiceClass(c.id)}" data-act="choice" data-key="${c.id}" ${art ? 'aria-label="' + escape(c.alt) + '"' : 'lang="en"'}>
             ${art ? `<span class="pic" style="background-position:${c.image % 5 * 25}% ${Math.floor(c.image / 5) * 100 / 3}%"></span>` : escape(c.text)}
             ${selected.includes(c.id) && (completed || lastWrong) ? icon(completed?'check':'close'):''}</button>`
        ).join('')}</div>`;
    }
    function renderGame(focusId) {
      const game = games[activeGame];
      const { total, question:q } = state;
      const count = completed ? completed.progress : state.progress;
      const note = completed || lastWrong;
      const text = note?.feedback?.detail || (activeGame === 'pairs' && state.feedback?.correct ? state.feedback.detail : '');
      const countText = activeGame === 'pairs' ? count + ' / ' + total + ' paires' :
        'Défi ' + (state.progress + 1) + ' / ' + total;
      main.innerHTML = `<section class="round ${activeGame}">
        <div class="round-head">
        <button class="minor" data-act="home">${icon('back')}Jeux</button>
        <span>${world[1]} <b>·</b> ${level}</span>
        <button class="tool" data-act="restart" aria-label="Recommencer la partie" title="Recommencer la partie">${icon('restart')}</button></div>
        <div class="sheet">
        <div class="round-title"><span class="thumb"><span class="scene"></span></span><h1 tabindex="-1">${game[0]}</h1></div>
        <div class="meter"><div class="track" role="progressbar" aria-label="Défis réussis" aria-valuenow="${count}" aria-valuemax="${total}"><div style="width:${count/total*100}%"></div></div>${countText}</div>
        <p class="instruction">${game[2]}</p>
        <div class="challenge" ${completed || busy ? 'inert' : ''}>${question(q)}</div>
        <div class="response ${completed ? 'good' : lastWrong ? 'retry' : ''}" role="status">
        ${text ? '<span>' + (completed ? 'Bravo ! ' : '') + escape(text) + '</span>' : ''}
        ${completed && !busy ? `<button class="cta" data-act="next">${completed.done?'Mon résultat':'Suivant'}${icon('next')}</button>` : ''}
        </div></div></section>`;
      if (completed && !busy) {
        const next = el('[data-act="next"]');
        next?.focus({preventScroll:true});
        next?.scrollIntoView({block:'nearest'});
      }
      else if (focusId) el(focusId)?.focus({preventScroll:true});
    }
    function finish() {
      cue('win');
      changePage('finish');
      const result = activeGame === 'pairs'
        ? state.total + ' paires trouvées en ' + state.step + ' tours.'
        : state.progress + ' défis réussis, dont ' + state.firstTry + ' du premier coup.';
      main.innerHTML = `<section class="sheet final ${activeGame}">${lumi}${stars(state.stars)}
        <h1>Bravo, ${escape(options.name)} !</h1><p>${result}</p><p>${games[activeGame][0]} · ${world[1]} · ${level}</p>
        <div class="actions"><button data-act="home" class="minor">${icon('back')}Les jeux</button>
          <button class="cta" data-act="start" data-key="${activeGame}">${icon('restart')}Rejouer</button></div></section>`;
    }
    async function answer(value) {
      const token = tick;
      busy = true;
      lastWrong = null;
      renderGame();
      try {
        const result = await options.api.answer({ sessionId:state.sessionId, step:state.step, answer:value });
        if (tick !== token) return;
        const ok = result.feedback.correct;
        cue(ok ? 'correct' : 'wrong');
        if (ok) {
          completed = result;
          if (result.done) {
            records[[world[0],level,activeGame].join('/')] = Math.max(score(activeGame), result.stars);
            save();
          }
        } else {
          state = result;
          lastWrong = result;
        }
        if (activeGame === 'pairs' && !result.done) {
          renderGame();
          timer = setTimeout(() => {
            state = result;
            selected = [];
            completed = null;
            busy = false;
            renderGame();
          }, ok ? 480 : 1450);
        } else {
          busy = false;
          renderGame();
        }
      } catch (error) { if (tick === token) problem(error); }
    }
    function pick(id) {
      if (!state || completed || busy) return;
      lastWrong = null;
      if (activeGame === 'pairs') {
        if (selected.includes(id) || state.question.matched.includes(id)) return;
        selected.push(id);
        cue('flip');
        if (selected.length === 2) answer([...selected]);
        else {
          const card = el('[data-act="choice"][data-key="' + id + '"]');
          card.classList.add('shown');
          card.setAttribute('aria-label',state.question.choices.find(c => c.id === id).text);
          el('.response').textContent = '';
        }
      } else if (activeGame === 'sentence') {
        if (!selected.includes(id)) selected.push(id);
        renderGame('[data-act="choice"]:not(:disabled),[data-act="check"]:not(:disabled)');
      } else {
        selected = [id];
        answer(id);
      }
    }
    function closeDialog() {
      const wasInterrupted = dialog.dataset.interrupted === 'true';
      delete dialog.dataset.interrupted;
      dialog.close();
      if (wasInterrupted) menu();
    }
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
    shadow.querySelector('.games').addEventListener('click', event => {
      if (event.target === dialog) { closeDialog(); return; }
      const button = event.target.closest('button[data-act]');
      if (!button || button.disabled) return;
      const { act, key } = button.dataset;
      if (act !== 'sound' && act !== 'start' && act !== 'choice') cue('tap');
      if (act === 'home' || act === 'start') delete dialog.dataset.interrupted;
      switch (act) {
        case 'home': menu(); break;
        case 'exit': stop(); options.exit(); break;
        case 'worlds': chooseWorld(); break;
        case 'levels': chooseLevel(); break;
        case 'rewards': rewards(); break;
        case 'download': download(); break;
        case 'sound': sound = !sound; save(); nav(); cue('tap'); el('[data-act="sound"]').focus({preventScroll:true}); break;
        case 'close': closeDialog(); break;
        case 'world':
          if (options.openWorlds.includes(worlds[key][0])) {
            world = worlds[key]; options.onWorld?.(world[0]); menu();
          }
          break;
        case 'level': if (demo) { level = key; menu(); } break;
        case 'start': start(key); break;
        case 'choice': pick(key); break;
        case 'restart':
          popup('Recommencer ?', '<p>Tu reprendras ce jeu depuis le début.</p><div class="actions"><button data-act="close" class="minor">Continuer</button><button class="cta" data-act="start" data-key="' + activeGame + '">Recommencer</button></div>');
          break;
        case 'remove':
          if (!busy && !completed) { lastWrong = null; selected = selected.filter(id => id !== key); renderGame(); }
          break;
        case 'clear': if (!busy && !completed) { selected = []; lastWrong = null; renderGame(); } break;
        case 'check': if (!busy && !completed) answer([...selected]); break;
        case 'next':
          if (!completed || busy) return;
          state = completed;
          completed = lastWrong = null;
          selected = [];
          if (state.done) finish();
          else { renderGame('h1'); window.scrollTo(0,0); }
          break;
      }
    });
    menu();
    return { destroy() { stop(); shadow.replaceChildren(); } };
  }
  window.CurioGames = { mount };
})();
