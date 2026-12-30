/* 게임 모음 서버: 첫 화면과 송비를 보여 주고, 옆 폴더에 있는 게임은 누를 때 켜 준다.  설치할 것 없이 node server.js */
const http = require('http'), fs = require('fs'), path = require('path'), {spawn} = require('child_process');
const PORT = +process.env.PORT || 7890, HOST = process.env.RENDER || process.env.HUB_PUBLIC ? '0.0.0.0' : 'localhost', ROOT = __dirname;
const GAMES = { // 폴더는 이 저장소 옆에 있는 프로젝트, 포트는 모음 전용
  sam:{dir:'sam', main:'server/server.js', port:7901},
  company:{dir:'컴퍼니', main:'server.js', port:7902},
  defence:{dir:'디팬스', main:'server.js', port:7903},
  hegemony:{dir:'패권', main:'server.js', port:7904},
  dalmuti:{dir:'달무티', main:'server.js', port:7905},
};
const LOCAL = HOST === 'localhost', where = g => path.join(ROOT, '..', g.dir);
const ready = g => LOCAL && fs.existsSync(path.join(where(g), g.main)) && fs.existsSync(path.join(where(g), 'node_modules'));
const ping = g => new Promise(ok => { const q = http.get({host:'127.0.0.1', port:g.port, path:'/', timeout:900}, r => { r.resume(); ok(r.statusCode < 500); }); q.on('error', () => ok(false)); q.on('timeout', () => q.destroy()); });
async function launch(g){
  if(await ping(g)) return true;
  if(!g.proc){ const p = g.proc = spawn(process.execPath, ['-r', path.join(ROOT, 'child.js'), g.main], {cwd:where(g), env:{...process.env, PORT:String(g.port)}, stdio:['pipe', 'ignore', 'ignore'], windowsHide:true}); p.on('exit', () => { g.proc = null; }); p.on('error', () => { g.proc = null; }); }
  for(let i=0;i<40;i++){ await new Promise(r => setTimeout(r, 250)); if(await ping(g)) return true; if(!g.proc) return false; } return false; }
const TYPE = {'.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml'};
const OPEN = /^\/(index\.html|hub\/[\w.-]+|(songbi|songdo|ship|wing|sky|route)\/.*)?$/;      // 이 밖의 파일은 보여 주지 않는다
http.createServer(async (q, r) => {
  const send = (c, b, t = 'text/plain; charset=utf-8', h = {}) => { r.writeHead(c, {'Content-Type':t, 'Cache-Control':'no-cache', ...h}); r.end(b); }, json = (c, o) => send(c, JSON.stringify(o), TYPE['.json']);
  let u; try { u = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])); } catch(e){ return send(400, '잘못된 주소'); }
  if(u === '/healthz') return send(200, 'ok');
  if(u === '/api/games') return json(200, Object.fromEntries(Object.entries(GAMES).map(([k, g]) => [k, ready(g)])));
  const m = /^\/api\/launch\/(\w+)$/.exec(u);
  if(m){ const g = Object.hasOwn(GAMES, m[1]) && GAMES[m[1]]; if(q.method !== 'POST' || !q.headers['x-hub'] || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host || '')) return json(403, {ok:false}); if(!g || !ready(g)) return json(404, {ok:false}); const ok = await launch(g); return json(ok ? 200 : 500, {ok, url:`http://localhost:${g.port}/`}); }
  if(u === '/songbi' || u === '/songdo' || u === '/ship' || u === '/wing' || u === '/sky' || u === '/route') return send(301, '', undefined, {Location:u + '/'});
  if(!OPEN.test(u) || u.includes('/.') || u.includes('\\')) return send(404, '없는 주소입니다');
  const f = path.join(ROOT, u.endsWith('/') ? u + 'index.html' : u); if(!f.startsWith(ROOT + path.sep)) return send(404, '없는 주소입니다');
  fs.readFile(f, (e, b) => e ? send(404, '없는 주소입니다') : send(200, b, TYPE[path.extname(f)] || 'application/octet-stream'));
}).listen(PORT, HOST, () => console.log(`게임 모음: http://localhost:${PORT}`));
const stop = () => { for(const g of Object.values(GAMES)) g.proc?.kill(); process.exit(); }; process.on('SIGINT', stop); process.on('SIGTERM', stop); process.on('exit', () => { for(const g of Object.values(GAMES)) g.proc?.kill(); });
