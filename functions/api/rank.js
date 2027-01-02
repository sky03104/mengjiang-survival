// 排行榜。資料庫綁定名稱是 DB（Cloudflare D1），資料表第一次使用時自動建立。
// GET  ?me=<公開 id>  兩張前 100 名（每 10 分鐘重算一次）＋自己的即時名次
// POST { token, name, stage, sec, sh, sm, score, wave, et, eh, em }  加入、改名、更新成績（只會變好，不會變差）。sm、em 是那場帶的招式
// POST { op: 'name', name }  只問這個名字能不能用，不存
// DELETE { token }  退出，整筆刪除
// token 只存在玩家手機裡，資料庫只存它的雜湊當 id，排行榜的表外流也不能冒用別人（有開雲端存檔的人，鑰匙會跟著存檔放在 s 表）。沒有存 IP、信箱這類個人資料。
const FRESH = 600, TOP = 100, JOINS = 40;   // 名單幾秒重算一次、列幾名、每分鐘最多幾位新玩家加入（擋灌水）
const BAD = /幹你|幹妳|操你|操妳|肏|雞掰|機掰|靠北|靠杯|他媽|媽的|賤人|婊|妓|強姦|強暴|fuck|shit|bitch|nigg|官方|管理員|客服|admin/i;
export const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const now = () => Math.floor(Date.now() / 1000);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const idOf = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mjsc:' + t)))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');

let ready;   // 每個執行個體只檢查一次資料表
export const init = db => ready ||= db.batch([
  'CREATE TABLE IF NOT EXISTS ban (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, at INTEGER NOT NULL)',   // boss.html 處理過的人：out 移除、name 暱稱被改掉
  'CREATE TABLE IF NOT EXISTS p (id TEXT PRIMARY KEY, name TEXT NOT NULL, stage INTEGER NOT NULL, sec INTEGER NOT NULL, sh TEXT NOT NULL, score INTEGER NOT NULL, wave INTEGER NOT NULL, et INTEGER NOT NULL, eh TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS p_stage ON p (stage DESC, sec)', 'CREATE INDEX IF NOT EXISTS p_score ON p (score DESC)',
  'CREATE TABLE IF NOT EXISTS snap (k TEXT PRIMARY KEY, at INTEGER NOT NULL, body TEXT NOT NULL)',
].map(s => db.prepare(s))).then(async () => { for (const c of ['sm', 'em']) try { await db.prepare(`SELECT ${c} FROM p LIMIT 1`).first(); } catch { await db.prepare(`ALTER TABLE p ADD COLUMN ${c} TEXT NOT NULL DEFAULT ''`).run().catch(() => {}); } }).catch(e => { ready = null; throw e; });   // 舊資料表補兩欄：那場帶的招式

// 每小時的 00、10、20、30、40、50 分換新名單，大家看到的倒數才會一樣
const slot = t => Math.floor(t / FRESH);
// 名單先算好存一列，大家都讀這一列，讀取量就跟人數無關
async function board(db) {
  const s = await db.prepare("SELECT at, body FROM snap WHERE k = 'top'").first(), t = now(); if (s && slot(s.at) === slot(t)) return { at: s.at, ...JSON.parse(s.body) };
  const [a, b, n] = await db.batch([
    db.prepare('SELECT id, name, stage, sec, sh, sm FROM p WHERE stage > 0 ORDER BY stage DESC, sec LIMIT ?').bind(TOP),
    db.prepare('SELECT id, name, score, wave, et, eh, em FROM p WHERE score > 0 ORDER BY score DESC LIMIT ?').bind(TOP),
    db.prepare('SELECT COUNT(*) n FROM p')]);
  const o = { stage: a.results, endless: b.results, n: n.results[0].n };
  await db.prepare("INSERT INTO snap (k, at, body) VALUES ('top', ?, ?) ON CONFLICT (k) DO UPDATE SET at = excluded.at, body = excluded.body").bind(t, JSON.stringify(o)).run(); return { at: t, ...o };
}
async function ranks(db, r) {
  const [a, b] = await db.batch([db.prepare('SELECT COUNT(*) n FROM p WHERE stage > ?1 OR (stage = ?1 AND sec < ?2)').bind(r.stage, r.sec), db.prepare('SELECT COUNT(*) n FROM p WHERE score > ?').bind(r.score)]);
  return { stage: r.stage ? a.results[0].n + 1 : 0, endless: r.score ? b.results[0].n + 1 : 0 };
}
// 每分鐘的新加入人數有上限
export async function busy(db, k) {
  const m = Math.floor(now() / 60), r = await db.prepare("INSERT INTO snap (k, at, body) VALUES (?2, ?1, '1') ON CONFLICT (k) DO UPDATE SET body = CASE WHEN at = ?1 THEN body + 1 ELSE 1 END, at = ?1 RETURNING body").bind(m, k).first(); return +r.body > JOINS;
}
const cleanName = s => typeof s === 'string' ? s.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}\u115f\u1160\u3164]/gu, '').replace(/\s+/g, ' ').trim() : '';
const kit = m => typeof m === 'string' && m.length <= 260 && /^(\+?[a-z]{2,9}[1-5]?(\.|$)){1,24}$/.test(m) ? m : '';   // 招式清單只收代號，格式不對就當沒有
// 明顯不可能的成績直接退回。擋不住懂程式的人，只擋亂填的
function sane(q) {
  const hero = h => h === '' || /^[a-z]{2,16}$/.test(h);
  if (!int(q.stage, 0, 999) || !int(q.sec, 0, 9999) || !int(q.score, 0, 1e9) || !int(q.wave, 0, 999) || !int(q.et, 0, 36000) || !hero(q.sh) || !hero(q.eh)) return false;
  if (q.stage && q.sec < 190) return false; if (!q.score) return true;
  return q.et > 0 && q.wave <= q.et / 25 + 1 && q.score <= q.et * 420 + 500 * q.wave * (q.wave + 1);
}
async function body(request) { const t = await request.text(); if (t.length > 2000) return null; try { const q = JSON.parse(t); if (q?.op === 'name') return q; return q && typeof q === 'object' && /^[0-9a-z]{20,40}$/.test(q.token) ? q : null; } catch { return null; } }

export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503);
  try {
    await init(db);
    if (request.method === 'GET') {
      const me = new URL(request.url).searchParams.get('me') || '', o = await board(db); o.left = FRESH - now() % FRESH; if (!/^[0-9a-f]{16}$/.test(me)) return J(o);   // left：再幾秒會重算名單，給畫面倒數用
      const r = await db.prepare('SELECT * FROM p WHERE id = ?').bind(me).first(); return J({ ...o, me: r ? { ...r, rank: await ranks(db, r) } : null });
    }
    if (request.method !== 'POST' && request.method !== 'DELETE') return J({ err: 'method' }, 405);
    const from = request.headers.get('origin'); if (from && from !== new URL(request.url).origin) return J({ err: 'origin' }, 403);
    const q = await body(request); if (!q) return J({ err: 'bad' }, 400);
    if (q.op === 'name') { const n = cleanName(q.name), l = [...n].length; return !l || l > 8 ? J({ err: 'name' }, 400) : BAD.test(n.replace(/\s/g, '')) ? J({ err: 'word' }, 400) : J({ ok: 1 }); }
    const id = await idOf(q.token);
    if (request.method === 'DELETE') { await db.batch([db.prepare('DELETE FROM p WHERE id = ?').bind(id), db.prepare("DELETE FROM snap WHERE k = 'top'")]); return J({ ok: 1 }); }
    const bn = await db.prepare('SELECT kind, name FROM ban WHERE id = ?').bind(id).first(); if (bn?.kind === 'out') return J({ err: 'out' }, 403); if (bn && cleanName(q.name) === bn.name) q.name = '玩家' + id.slice(0, 4);
    const name = cleanName(q.name), len = [...name].length; if (!len || len > 8) return J({ err: 'name' }, 400); if (BAD.test(name.replace(/\s/g, ''))) return J({ err: 'word' }, 400); if (!sane(q)) return J({ err: 'score' }, 400);
    const o = await db.prepare('SELECT * FROM p WHERE id = ?').bind(id).first(); if (o && now() - o.at < 2) return J({ err: 'slow' }, 429); if (!o && await busy(db, 'join')) return J({ err: 'busy' }, 429);
    const r = { id, name, stage: 0, sec: 0, sh: '', score: 0, wave: 0, et: 0, eh: '', sm: '', em: '', ...o, name };
    if (q.stage > r.stage || (q.stage === r.stage && q.sec < r.sec)) Object.assign(r, { stage: q.stage, sec: q.sec, sh: q.sh, sm: kit(q.sm) }); if (q.score > r.score) Object.assign(r, { score: q.score, wave: q.wave, et: q.et, eh: q.eh, em: kit(q.em) });
    if (!o || ['name', 'stage', 'sec', 'score'].some(k => o[k] !== r[k])) await db.prepare('INSERT OR REPLACE INTO p (id, name, stage, sec, sh, score, wave, et, eh, at, sm, em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, r.name, r.stage, r.sec, r.sh, r.score, r.wave, r.et, r.eh, now(), r.sm, r.em).run();
    return J({ me: { ...r, rank: await ranks(db, r) } });
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
