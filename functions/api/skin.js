// 造型兌換。POST { op: 'redeem', code, dev }，成功回 { pack, key }；key 是解開 assets/skin/*.bin 的鑰匙。
// 一組碼最多 3 台裝置，同一台可以重複兌換。資料庫不存兌換碼，只存雜湊；dev 是手機自己隨機產生的編號，不是個人資料。
// 發碼：INSERT INTO skcode (id, pack, dev, at) VALUES (<idOf('skin:' + 碼)>, 'ny', '[]', <秒>)；停用一組碼就刪掉那一列。鑰匙放 skkey，不可以寫進程式庫。
import { J, now, idOf } from './rank.js';
const MAX = 3; let ready;
const init = db => ready ||= db.batch([
  'CREATE TABLE IF NOT EXISTS skcode (id TEXT PRIMARY KEY, pack TEXT NOT NULL, dev TEXT NOT NULL, at INTEGER NOT NULL)', 'CREATE TABLE IF NOT EXISTS skkey (pack TEXT PRIMARY KEY, key TEXT NOT NULL)',
].map(s => db.prepare(s))).catch(e => { ready = null; throw e; });
export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'POST') return J({ err: 'method' }, 405);
  const from = request.headers.get('origin'); if (from && from !== new URL(request.url).origin) return J({ err: 'origin' }, 403);
  let q; try { const t = await request.text(); q = t.length < 400 ? JSON.parse(t) : null; } catch {}
  if (!q || q.op !== 'redeem' || !/^[2-9a-hjkmnp-z]{12}$/.test(q.code) || !/^[0-9a-f]{16}$/.test(q.dev)) return J({ err: 'bad' }, 400);
  try {
    await init(db); const id = await idOf('skin:' + q.code);
    for (let i = 0; i < 4; i++) {   // 兩台同時兌換時，比對沒過就重讀一次再試，才不會超過台數
      const c = await db.prepare('SELECT pack, dev FROM skcode WHERE id = ?').bind(id).first(); if (!c) return J({ err: 'none' }, 404);
      const L = JSON.parse(c.dev); if (!L.includes(q.dev)) { if (L.length >= MAX) return J({ err: 'full' }, 409); const r = await db.prepare('UPDATE skcode SET dev = ?1, at = ?2 WHERE id = ?3 AND dev = ?4').bind(JSON.stringify([...L, q.dev]), now(), id, c.dev).run(); if (!r.meta.changes) continue; }
      const k = await db.prepare('SELECT key FROM skkey WHERE pack = ?').bind(c.pack).first(); return k ? J({ pack: c.pack, key: k.key }) : J({ err: 'off' }, 503);
    }
    return J({ err: 'server' }, 500);
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
