// 咖哩專用（boss.html）。每次都是 POST { key, op, ... }，key 對不上一律回 401。資料庫只存 key 的雜湊（skadm），第一把要自己放進去。
//   list                最近開通的、還有幾筆沒開通
//   open  { no }        開通一組取貨碼
//   check { code }      查一組取貨碼（8 碼）或兌換碼（12 碼）
//   again { code }      玩家弄丟了：舊的停用，換一組新的兌換碼
//   stop  { code }      停用（退款）
//   make  { pack, n }   產生 n 組兌換碼，只會顯示這一次
//   dash  { days }      儀表板：最近幾天的玩家、場數、收入、關卡、主角
//   ranks { tab, q }    排行榜前 100 名，或用暱稱找
//   rdel  { id, kind }  out 移除成績（之後也不能再上榜）、name 把暱稱改掉；undo 復原
//   anns                公告全部列出來
//   asave { id?, txt, a, b }  新增或修改公告（a、b 是開始和結束日 2027-01-03）；arun { id, run } 開始或結束；adel { id } 刪除
//   paykey              問綠界金鑰對不對，不會產生訂單
//   rekey { next }      換一把新鑰匙，舊的馬上失效
import { J, now, idOf } from './rank.js';
import { init as rankInit } from './rank.js';
import { openOrder } from './skin.js';
import { init, setup, probe } from './pay.js';
import { init as statInit, day } from './stat.js';
import { init as annInit } from './ann.js';
const ABC = '23456789abcdefghjkmnpqrstuvwxyz', KEY = /^[0-9a-z]{32}$/;
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mjboss:' + t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const code12 = () => { let s = ''; while (s.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 248 && s.length < 12) s += ABC[x % 31]; return s; };
const clean = t => typeof t === 'string' ? t.normalize('NFKC').toLowerCase().replace(/[^0-9a-z]/g, '') : '';
export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'POST') return J({ err: 'method' }, 405);
  const from = request.headers.get('origin'); if (from && from !== new URL(request.url).origin) return J({ err: 'origin' }, 403);
  let q; try { const t = await request.text(); q = t.length < 1500 ? JSON.parse(t) : null; } catch {} if (!q || !KEY.test(q.key)) return J({ err: 'key' }, 401);
  try {
    await init(db); await db.prepare('CREATE TABLE IF NOT EXISTS skadm (h TEXT PRIMARY KEY)').run(); const h = await sha(q.key);
    if (!await db.prepare('SELECT 1 FROM skadm WHERE h = ?').bind(h).first()) return J({ err: 'key' }, 401);
    const add = async pack => { const c = code12(); await db.prepare("INSERT INTO skc (id, pack, dev, at) VALUES (?, ?, '[]', ?)").bind(await idOf('skin:' + c), pack, now()).run(); return c; };
    if (q.op === 'list') {
      const [a, b, c, w] = await db.batch([db.prepare('SELECT no, pack, paid, off, (SELECT COUNT(*) FROM skt WHERE skt.no = sko.no AND skt.paid IS NOT NULL) auto FROM sko WHERE paid IS NOT NULL ORDER BY paid DESC LIMIT 30'), db.prepare('SELECT COUNT(*) n FROM sko WHERE paid IS NOT NULL'), db.prepare('SELECT pack FROM skkey'), db.prepare('SELECT no, pack, at FROM sko WHERE paid IS NULL AND at > ? ORDER BY at DESC LIMIT 20').bind(now() - 3 * 86400)]);
      return J({ done: a.results, n: b.results[0].n, packs: c.results.map(x => x.pack), wait: w.results, pay: !setup(env) ? 'off' : setup(env).stage ? 'test' : 'on' });
    }
    if (q.op === 'dash') {
      await statInit(db); await rankInit(db); const n = [1, 7, 30].includes(q.days) ? q.days : 7, d30 = day(now() - 29 * 86400), d0 = day(now() - (n - 1) * 86400);
      const [A, B, C, D, E] = await db.batch([
        db.prepare("SELECT d, k, n, v FROM st WHERE d >= ? AND k IN ('u', 'g') ORDER BY d").bind(d30),
        db.prepare("SELECT date(paid + 28800, 'unixepoch') d, COUNT(*) n, SUM(price) v FROM sko WHERE paid IS NOT NULL AND off IS NULL GROUP BY 1 ORDER BY 1 DESC LIMIT 400"),
        db.prepare("SELECT k, SUM(n) n, SUM(v) v FROM st WHERE d >= ? AND k NOT IN ('u', 'g') GROUP BY k").bind(d0),
        db.prepare('SELECT COUNT(*) n FROM p'), db.prepare('SELECT COUNT(*) n FROM sko WHERE paid IS NULL AND at > ?').bind(now() - 3 * 86400)]);
      const has = await db.prepare("SELECT 1 FROM sqlite_master WHERE name = 's'").first(), cl = has ? await db.prepare('SELECT COUNT(*) n FROM s').first() : { n: 0 };
      return J({ today: day(), from: d30, use: A.results, sale: B.results, sum: C.results, rank: D.results[0].n, wait: E.results[0].n, cloud: cl.n });
    }
    if (q.op === 'ranks') {
      await rankInit(db); const e = q.tab === 'endless', f = typeof q.q === 'string' ? q.q.trim().slice(0, 8) : '', by = e ? 'score DESC' : 'stage DESC, sec', w = e ? 'score > 0' : 'stage > 0';
      const [a, b] = await db.batch([f ? db.prepare(`SELECT id, name, stage, sec, sh, score, wave, et, eh FROM p WHERE instr(name, ?) > 0 ORDER BY ${by} LIMIT 100`).bind(f) : db.prepare(`SELECT id, name, stage, sec, sh, score, wave, et, eh FROM p WHERE ${w} ORDER BY ${by} LIMIT 100`), db.prepare('SELECT id, kind, name, at FROM ban ORDER BY at DESC LIMIT 50')]);
      return J({ list: a.results, ban: b.results });
    }
    if (q.op === 'rdel') {
      await rankInit(db); if (!/^[0-9a-f]{16}$/.test(q.id)) return J({ err: 'bad' }, 400); const top = db.prepare("DELETE FROM snap WHERE k = 'top'");
      if (q.kind === 'undo') { await db.prepare('DELETE FROM ban WHERE id = ?').bind(q.id).run(); return J({ ok: 1 }); }
      const r = await db.prepare('SELECT name FROM p WHERE id = ?').bind(q.id).first(); if (!r) return J({ err: 'none' }, 404); if (q.kind !== 'out' && q.kind !== 'name') return J({ err: 'bad' }, 400);
      await db.batch([db.prepare('INSERT OR REPLACE INTO ban (id, kind, name, at) VALUES (?, ?, ?, ?)').bind(q.id, q.kind, r.name, now()), q.kind === 'out' ? db.prepare('DELETE FROM p WHERE id = ?').bind(q.id) : db.prepare('UPDATE p SET name = ? WHERE id = ?').bind('玩家' + q.id.slice(0, 4), q.id), top]); return J({ ok: 1 });
    }
    if (/^a(nns|save|run|del)$/.test(q.op)) {
      await annInit(db); const id = Number.isInteger(q.id) ? q.id : 0;
      if (q.op === 'asave') {
        const txt = typeof q.txt === 'string' ? q.txt.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim() : '', ok = d => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)); if (!txt || [...txt].length > 120 || !ok(q.a) || !ok(q.b) || q.a > q.b) return J({ err: 'bad' }, 400);
        if (id) await db.prepare('UPDATE ann SET txt = ?, a = ?, b = ? WHERE id = ?').bind(txt, q.a, q.b, id).run(); else await db.prepare('INSERT INTO ann (txt, a, b, at) VALUES (?, ?, ?, ?)').bind(txt, q.a, q.b, now()).run();
      }
      if (q.op === 'arun') await db.prepare('UPDATE ann SET run = ? WHERE id = ?').bind(q.run ? 1 : 0, id).run(); if (q.op === 'adel') await db.prepare('DELETE FROM ann WHERE id = ?').bind(id).run();
      return J({ today: day(), list: (await db.prepare('SELECT id, txt, a, b, run FROM ann ORDER BY run DESC, id DESC LIMIT 100').all()).results });
    }
    if (q.op === 'paykey') { const E = setup(env); if (!E) return J({ err: 'payoff' }); return J({ ok: 1, good: await probe(E).catch(e => { console.error('問綠界失敗', e); return null; }) }); }
    if (q.op === 'rekey') { if (!KEY.test(q.next) || q.next === q.key) return J({ err: 'bad' }, 400); await db.prepare('UPDATE skadm SET h = ? WHERE h = ?').bind(await sha(q.next), h).run(); return J({ ok: 1 }); }
    if (q.op === 'make') { const n = Math.floor(q.n); if (!(n >= 1 && n <= 30) || !await db.prepare('SELECT 1 FROM skkey WHERE pack = ?').bind(String(q.pack)).first()) return J({ err: 'bad' }, 400); const L = []; for (let i = 0; i < n; i++) L.push(await add(q.pack)); return J({ codes: L }); }
    const c = clean(q.op === 'open' ? q.no : q.code), od = c.length === 8; if (!/^([2-9a-hjkmnp-z]{8}|[2-9a-hjkmnp-z]{12})$/.test(c) || (q.op === 'open' && !od)) return J({ err: 'bad' }, 400);
    const id = await idOf((od ? 'order:' : 'skin:') + c), o = od && await db.prepare('SELECT pack, at, paid FROM sko WHERE no = ?').bind(c).first();
    if (q.op === 'open') {
      if (!o) return J({ err: 'none' }, 404); if (o.paid) return J({ err: 'done', paid: o.paid }, 409);
      await openOrder(db, c); return J({ ok: 1, pack: o.pack });
    }
    const s = await db.prepare('SELECT pack, pass, dev FROM skc WHERE id = ?').bind(id).first(); if (!s && !o) return J({ err: 'none' }, 404);
    if (q.op === 'check') return J({ kind: od ? 'order' : 'code', pack: (s || o).pack, state: s ? s.pass ? 'on' : 'new' : o.paid ? 'stop' : 'wait', dev: s ? JSON.parse(s.dev).length : 0, paid: o ? o.paid : null });
    if (!s) return J({ err: 'stop' }, 409);
    if (q.op === 'stop') { await db.batch([db.prepare('DELETE FROM skc WHERE id = ?').bind(id), db.prepare('UPDATE sko SET off = 1 WHERE no = ?').bind(od ? c : '')]); return J({ ok: 1 }); }   // 退款的不算收入
    if (q.op === 'again') { const n = await add(s.pack); await db.prepare('DELETE FROM skc WHERE id = ?').bind(id).run(); return J({ codes: [n] }); }
    return J({ err: 'bad' }, 400);
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
