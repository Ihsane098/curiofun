/** Construction locale sans dépendances. Les données embarquées sont réservées à la démo. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = filename => fs.readFileSync(path.join(__dirname, filename), 'utf8');
const data = file => {
  const mime = file.endsWith('woff2') ? 'font/woff2' : 'image/webp';
  return 'data:' + mime + ';base64,' + fs.readFileSync(path.join(__dirname, file)).toString('base64');
};
const css = file => read(file).replace(/url\("\.\/(assets\/[^"]+)"\)/g, (_,url) => 'url("' + data(url) + '")');
const assets = Object.fromEntries(['avatars/avatar-3.webp',
  ...['foret-verte','cascade-bleue','sommets-etoiles','chateau-soleil'].map(id=>'backgrounds/' + id + '.webp'),
  'games/lumi.webp'].map(name => [name,data('assets/' + name)]));
const build = (downloads) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#d6eeff"><title>CurioFun · Les mini-jeux</title>
<link rel="icon" href="data:,">
<style>html,body{margin:0;background:#c5ecff} ${css('games-fonts.css')}</style>
<!-- Fredoka et Nunito, SIL Open Font License
${read('assets/games/LICENSE-fredoka.txt')}
${read('assets/games/LICENSE-nunito.txt')}
-->
</head><body>
<div id="cf-games"></div>
<noscript>Active JavaScript pour essayer les jeux de CurioFun.</noscript>
<script>
${read('games-sound.js')}
${read('games.js')}
(() => {
 const modules = {
  '../data/games-words.json': ${read('BACKEND/data/games-words.json')},
  '../data/games-pictures': (()=>{const module={};\n${read('BACKEND/data/games-pictures.js')}\nreturn module.exports;})()
 };
 const engine = (()=>{const module={}, require=id=>modules[id];\n${read('BACKEND/services/games-engine.js')}\nreturn module.exports;})();
 const assets = ${JSON.stringify(assets)};
 const style = ${JSON.stringify(css('games.css'))};
 let current;
 window.CurioGames.mount(document.querySelector('#cf-games'), {
  demo:true, downloads:${downloads}, name:'Maya', avatar:'avatar-3.webp', assets, style,
  worldId:'prairie-soleil', level:'Starter', openWorlds:Object.keys(modules['../data/games-pictures'].pools),
  api:{
    start(input){ current = engine.createSession(input); return engine.view(current); },
    answer({answer}){ return engine.submit(current, answer); }
  }
 });
})();
</script></body></html>`;
const dir = path.resolve(process.argv[2] || 'demo-games');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir,'CurioFun-Jeux.html'), build(false));
if(process.argv.includes('--downloads')) fs.writeFileSync(path.join(dir,'index.html'),build(true));
