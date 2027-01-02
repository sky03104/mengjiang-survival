// 雲端存檔。跟排行榜共用資料庫 DB，資料表第一次使用時自動建立。
// 每次都是 POST { op, code, ... }，雲端碼不放網址，才不會留在連線紀錄裡：
//   new  { data }        開新的一份
//   sync { rev, data? }  rev 跟雲端一樣就存 data（沒帶 data 只是問有沒有更新）；不一樣就不存，把雲端那份還給手機決定
//   get                  用雲端碼拿存檔
//   del                  整份刪除
// 資料庫不存雲端碼，只存它的雜湊；忘記雲端碼就找不回來。沒有存 IP、信箱這類個人資料。
import { J, now, idOf, busy } from './rank.js';
let ready;
const init = db => ready ||= db.batch([
  'CREATE TABLE IF NOT EXISTS s (id TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL, at INTEGER NOT NULL)', 'CREATE TABLE IF NOT EXISTS snap (k TEXT PRIMARY KEY, at INTEGER NOT NULL, body TEXT NOT NULL)',
].map(s => db.prepare(s))).catch(e => { ready = null; throw e; });
// 只收遊戲自己產生的格式（mj 網頁版、it itch.io 版），免得被拿來放別的東西
function okData(t) { if (typeof t !== 'string' || t.length > 6000) return false; try { const d = JSON.parse(t); return /^(mj|it)\d(-[0-9a-z.]+){5,12}$/.test(d.save) && Object.keys(d).every(k => k === 'save' || k === 'rk' || k === 'sk') && (!d.sk || (Object.keys(d.sk).length < 30 && Object.entries(d.sk).every(([k, v]) => /^[a-z0-9]{1,12}$/.test(k) && /^[2-9a-hjkmnp-z]{24}$/.test(v)))) && (!d.rk || (/^[0-9a-z]{20,40}$/.test(d.rk.token) && String(d.rk.name).length <= 20 && String(d.rk.id).length <= 20 && Object.keys(d.rk).length <= 3)); } catch { return false; } }

export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'POST') return J({ err: 'method' }, 405);
  const from = request.headers.get('origin'); if (from && from !== new URL(request.url).origin) return J({ err: 'origin' }, 403);
  let q; try { const t = await request.text(); q = t.length < 8000 ? JSON.parse(t) : null; } catch {} if (!q || !/^[2-9a-hjkmnp-z]{16}$/.test(q.code)) return J({ err: 'bad' }, 400);
  if (('data' in q || q.op === 'new') && !okData(q.data)) return J({ err: 'bad' }, 400);
  try {
    await init(db); const id = await idOf('save:' + q.code), t = now();
    if (q.op === 'new') { if (await busy(db, 'cloud')) return J({ err: 'busy' }, 429); const r = await db.prepare('INSERT INTO s (id, data, rev, at) VALUES (?, ?, 1, ?) ON CONFLICT (id) DO NOTHING').bind(id, q.data, t).run(); return r.meta.changes ? J({ rev: 1, at: t }) : J({ err: 'bad' }, 409); }
    if (q.op === 'del') { await db.prepare('DELETE FROM s WHERE id = ?').bind(id).run(); return J({ ok: 1 }); }
    if (q.op !== 'sync' && q.op !== 'get') return J({ err: 'bad' }, 400);
    if (q.op === 'sync' && q.data) { const r = await db.prepare('UPDATE s SET data = ?1, rev = rev + 1, at = ?2 WHERE id = ?3 AND rev = ?4 RETURNING rev').bind(q.data, t, id, Number(q.rev) || 0).first(); if (r) return J({ rev: r.rev, at: t }); }   // 一句話完成比對和寫入，兩支手機同時存也不會互相蓋掉
    const s = await db.prepare('SELECT data, rev, at FROM s WHERE id = ?').bind(id).first(); if (!s) return J({ err: 'none' }, 404);
    return J(q.op === 'sync' && s.rev === q.rev ? { rev: s.rev, at: s.at } : s);
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
