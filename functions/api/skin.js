// 造型兌換。兌換碼用一次就失效，之後憑「通行碼」pass 使用；pass 是手機自己產生的，只跟著雲端存檔走，不會顯示給玩家。
//   redeem { code, pass, dev }  兌換。同一個 pass 重送會成功（剛好斷線時可以再按一次），別人再用就回 used
//   use { pass, dev, join? }    開遊戲時確認這台還能用。join＝換到這台來用；同時最多 MAX 台，超過就停用最早的那台，被停用的回 moved
//   take { pass, next, dev }     用離線存檔碼搬家：整份移到這台、通行碼換成 next，原本的手機和那串存檔碼都失效
//   order { no, pack, pass, dev } 登記取貨碼 no。玩家付款時把 no 貼在綠界備註，咖哩在 boss.html 開通後，這台用 use + join 就拿得到
// 都成功回 { pack, key }，key 是解開 assets/skin/*.bin 的鑰匙。資料庫只存兌換碼和 pass 的雜湊；dev 是手機隨機產生的編號，不是個人資料。
// 發碼：INSERT INTO skc (id, pack, dev, at) VALUES (<idOf('skin:' + 碼)>, 'ny', '[]', <秒>)。玩家弄丟時，用兌換碼找到那一列，把 pass 改成 NULL、dev 改成 '[]' 就能重新兌換；退款就刪掉那一列。鑰匙放 skkey，不可以寫進程式庫。
import { J, now, idOf, busy } from './rank.js';
const MAX = 2; let ready;   // 兩台：iPhone 的 Safari 和主畫面 App 會算成兩台
export const ITEM = { ny: { name: '新年造型包', price: 69 } };   // 收費用的價錢，要跟 data.js 的 SKINS 一樣
export const init = db => ready ||= db.batch([
  'CREATE TABLE IF NOT EXISTS skc (id TEXT PRIMARY KEY, pack TEXT NOT NULL, pass TEXT, dev TEXT NOT NULL, at INTEGER NOT NULL)', 'CREATE UNIQUE INDEX IF NOT EXISTS skc_pass ON skc (pass)', 'CREATE TABLE IF NOT EXISTS skkey (pack TEXT PRIMARY KEY, key TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sko (no TEXT PRIMARY KEY, pack TEXT NOT NULL, pass TEXT NOT NULL, at INTEGER NOT NULL, paid INTEGER, price INTEGER, off INTEGER)',
  'CREATE TABLE IF NOT EXISTS snap (k TEXT PRIMARY KEY, at INTEGER NOT NULL, body TEXT NOT NULL)',   // busy() 要用
].map(s => db.prepare(s))).catch(e => { ready = null; throw e; });
export const openOrder = async (db, no) => db.batch([db.prepare("INSERT INTO skc (id, pack, pass, dev, at) SELECT ?1, pack, pass, '[]', ?2 FROM sko WHERE no = ?3 AND paid IS NULL ON CONFLICT DO NOTHING").bind(await idOf('order:' + no), now(), no), db.prepare('UPDATE sko SET paid = ? WHERE no = ? AND paid IS NULL').bind(now(), no)]);   // 開通一組取貨碼，重複呼叫沒關係
export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'POST') return J({ err: 'method' }, 405);
  const from = request.headers.get('origin'); if (from && from !== new URL(request.url).origin) return J({ err: 'origin' }, 403);
  let q; try { const t = await request.text(); q = t.length < 400 ? JSON.parse(t) : null; } catch {}
  if (!q || !/^[2-9a-hjkmnp-z]{24}$/.test(q.pass) || !/^[0-9a-f]{16}$/.test(q.dev) || !(q.op === 'use' || (q.op === 'order' && /^[2-9a-hjkmnp-z]{8}$/.test(q.no) && /^[a-z0-9]{1,12}$/.test(q.pack)) || (q.op === 'take' && /^[2-9a-hjkmnp-z]{24}$/.test(q.next)) || (q.op === 'redeem' && /^[2-9a-hjkmnp-z]{12}$/.test(q.code)))) return J({ err: 'bad' }, 400);
  try {
    await init(db); const pass = await idOf('pass:' + q.pass); let c;
    const give = async p => { const k = await db.prepare('SELECT key FROM skkey WHERE pack = ?').bind(p).first(); return k ? J({ pack: p, key: k.key }) : J({ err: 'off' }, 503); };
    if (q.op === 'order') {
      const same = await db.prepare('SELECT pass FROM sko WHERE no = ?').bind(q.no).first(); if (same) return same.pass === pass ? J({ ok: 1 }) : J({ err: 'dup' }, 409);
      if (!await db.prepare('SELECT 1 FROM skkey WHERE pack = ?').bind(q.pack).first()) return J({ err: 'off' }, 503); if (await busy(db, 'order')) return J({ err: 'busy' }, 429);
      await db.batch([db.prepare('INSERT INTO sko (no, pack, pass, at, price) VALUES (?, ?, ?, ?, ?) ON CONFLICT (no) DO NOTHING').bind(q.no, q.pack, pass, now(), ITEM[q.pack]?.price || 0), db.prepare('DELETE FROM sko WHERE paid IS NULL AND at < ?').bind(now() - 60 * 86400)]);   // 60 天沒付款的清掉
      return (await db.prepare('SELECT pass FROM sko WHERE no = ?').bind(q.no).first())?.pass === pass ? J({ ok: 1 }) : J({ err: 'dup' }, 409);
    }
    if (q.op === 'redeem') {
      const id = await idOf('skin:' + q.code); c = await db.prepare('UPDATE skc SET pass = ?1, dev = ?2, at = ?3 WHERE id = ?4 AND pass IS NULL RETURNING pack').bind(pass, JSON.stringify([q.dev]), now(), id).first(); if (c) return give(c.pack);   // 一句話完成，兩個人同時輸入也只有一個會成功
      c = await db.prepare('SELECT pack, pass FROM skc WHERE id = ?').bind(id).first(); return !c ? J({ err: 'none' }, 404) : c.pass === pass ? give(c.pack) : J({ err: 'used' }, 409);
    }
    if (q.op === 'take') {
      const next = await idOf('pass:' + q.next); c = await db.prepare('UPDATE skc SET pass = ?1, dev = ?2, at = ?3 WHERE pass = ?4 RETURNING pack').bind(next, JSON.stringify([q.dev]), now(), pass).first() || await db.prepare('SELECT pack FROM skc WHERE pass = ?').bind(next).first();   // 斷線重送時，已經換成 next 了也算成功
      return c ? give(c.pack) : J({ err: 'none' }, 404);
    }
    for (let i = 0; i < 4; i++) {   // 兩台同時搶時，比對沒過就重讀再試
      c = await db.prepare('SELECT pack, dev FROM skc WHERE pass = ?').bind(pass).first(); if (!c) return J({ err: 'none' }, 404);
      const L = JSON.parse(c.dev); if (L.includes(q.dev)) return give(c.pack); if (!q.join) return J({ err: 'moved' }, 409);
      const r = await db.prepare('UPDATE skc SET dev = ?1, at = ?2 WHERE pass = ?3 AND dev = ?4').bind(JSON.stringify([...L, q.dev].slice(-MAX)), now(), pass, c.dev).run(); if (r.meta.changes) return give(c.pack);
    }
    return J({ err: 'server' }, 500);
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
