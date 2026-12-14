// Serveur local du frontend CurioFun pour tester les jeux avec son API locale.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const publicFiles = new Set([
  '/index.html', '/styles.css', '/games.css', '/games-fonts.css', '/games.js', '/games-sound.js',
  '/api-client.js', '/appfr.js', '/auth.js', '/config.js', '/ai-service.js', '/voice-service.js', '/voice-ai.js', '/lumi-voice.js'
]);
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2',
  '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.webp':'image/webp', '.png':'image/png' };
http.createServer((req,res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
    const url = new URL(req.url, 'http://127.0.0.1:5173');
    const name = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const ext = path.extname(name);
    if (!publicFiles.has(name) && !(name.startsWith('/assets/') && Object.hasOwn(types,ext) &&
      !['.js','.html','.css'].includes(ext) && !name.includes('..') && !name.includes('\\'))) {
      return res.writeHead(404).end();
    }
    const file = fs.realpathSync(path.join(__dirname, name));
    if (!file.startsWith(__dirname + path.sep)) return res.writeHead(404).end();
    let data = fs.readFileSync(file);
    if (name === '/index.html') {
      data = data.toString().replace(/window\.CURIOFUN_API_BASE_URL = '[^']+';/,
        "window.CURIOFUN_API_BASE_URL = 'http://127.0.0.1:3000';");
      if (!data.includes("window.CURIOFUN_API_BASE_URL = 'http://127.0.0.1:3000';")) {
        return res.writeHead(500).end('Vérifie l’adresse de l’API dans index.html.');
      }
    }
    res.writeHead(200, { 'Content-Type': types[ext], 'Cache-Control':'no-store' }).end(data);
  } catch { res.writeHead(404).end(); }
}).listen(5173, '127.0.0.1', () => console.log('CurioFun local sur http://127.0.0.1:5173'));
