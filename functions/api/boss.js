// 咖哩專用（boss.html）。每次都是 POST { key, op, ... }，key 對不上一律回 401。資料庫只存 key 的雜湊（skadm），第一把要自己放進去。
//   list                最近開通的、還有幾筆沒開通
//   open  { no }        開通一組取貨碼
//   check { code }      查一組取貨碼（8 碼）或兌換碼（12 碼）
//   again { code }      玩家弄丟了：舊的停用，換一組新的兌換碼
//   stop  { code }      停用（退款）
//   make  { pack, n }   產生 n 組兌換碼，只會顯示這一次
//   rekey { next }      換一把新鑰匙，舊的馬上失效
import { J, now, idOf } from './rank.js';
import { init } from './skin.js';
const ABC = '23456789abcdefghjkmnpqrstuvwxyz', KEY = /^[0-9a-z]{32}$/;
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mjboss:' + t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const code12 = () => { let s = ''; while (s.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 248 && s.length < 12) s += ABC[x % 31]; return s; };
const clean = t => typeof t === 'string' ? t.normalize('NFKC').toLowerCase().replace(/[^0-9a-z]/g, '') : '';
export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'POST') return J({ err: 'method' }, 405);
  const from = request.headers.get('origin'); if (from && from !== new URL(request.url).origin) return J({ err: 'origin' }, 403);
  let q; try { const t = await request.text(); q = t.length < 400 ? JSON.parse(t) : null; } catch {} if (!q || !KEY.test(q.key)) return J({ err: 'key' }, 401);
  try {
    await init(db); await db.prepare('CREATE TABLE IF NOT EXISTS skadm (h TEXT PRIMARY KEY)').run(); const h = await sha(q.key);
    if (!await db.prepare('SELECT 1 FROM skadm WHERE h = ?').bind(h).first()) return J({ err: 'key' }, 401);
    const add = async pack => { const c = code12(); await db.prepare("INSERT INTO skc (id, pack, dev, at) VALUES (?, ?, '[]', ?)").bind(await idOf('skin:' + c), pack, now()).run(); return c; };
    if (q.op === 'list') {
      const [a, b, c] = await db.batch([db.prepare('SELECT no, pack, paid FROM sko WHERE paid IS NOT NULL ORDER BY paid DESC LIMIT 30'), db.prepare('SELECT COUNT(*) n FROM sko WHERE paid IS NOT NULL'), db.prepare('SELECT pack FROM skkey')]);
      return J({ done: a.results, n: b.results[0].n, packs: c.results.map(x => x.pack) });
    }
    if (q.op === 'rekey') { if (!KEY.test(q.next) || q.next === q.key) return J({ err: 'bad' }, 400); await db.prepare('UPDATE skadm SET h = ? WHERE h = ?').bind(await sha(q.next), h).run(); return J({ ok: 1 }); }
    if (q.op === 'make') { const n = Math.floor(q.n); if (!(n >= 1 && n <= 30) || !await db.prepare('SELECT 1 FROM skkey WHERE pack = ?').bind(String(q.pack)).first()) return J({ err: 'bad' }, 400); const L = []; for (let i = 0; i < n; i++) L.push(await add(q.pack)); return J({ codes: L }); }
    const c = clean(q.op === 'open' ? q.no : q.code), od = c.length === 8; if (!/^([2-9a-hjkmnp-z]{8}|[2-9a-hjkmnp-z]{12})$/.test(c) || (q.op === 'open' && !od)) return J({ err: 'bad' }, 400);
    const id = await idOf((od ? 'order:' : 'skin:') + c), o = od && await db.prepare('SELECT pack, at, paid FROM sko WHERE no = ?').bind(c).first();
    if (q.op === 'open') {
      if (!o) return J({ err: 'none' }, 404); if (o.paid) return J({ err: 'done', paid: o.paid }, 409);
      await db.batch([db.prepare("INSERT INTO skc (id, pack, pass, dev, at) SELECT ?1, pack, pass, '[]', ?2 FROM sko WHERE no = ?3 AND paid IS NULL ON CONFLICT DO NOTHING").bind(id, now(), c), db.prepare('UPDATE sko SET paid = ? WHERE no = ? AND paid IS NULL').bind(now(), c)]); return J({ ok: 1, pack: o.pack });
    }
    const s = await db.prepare('SELECT pack, pass, dev FROM skc WHERE id = ?').bind(id).first(); if (!s && !o) return J({ err: 'none' }, 404);
    if (q.op === 'check') return J({ kind: od ? 'order' : 'code', pack: (s || o).pack, state: s ? s.pass ? 'on' : 'new' : o.paid ? 'stop' : 'wait', dev: s ? JSON.parse(s.dev).length : 0, paid: o ? o.paid : null });
    if (!s) return J({ err: 'stop' }, 409);
    if (q.op === 'stop') { await db.prepare('DELETE FROM skc WHERE id = ?').bind(id).run(); return J({ ok: 1 }); }
    if (q.op === 'again') { const n = await add(s.pack); await db.prepare('DELETE FROM skc WHERE id = ?').bind(id).run(); return J({ codes: [n] }); }
    return J({ err: 'bad' }, 400);
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
