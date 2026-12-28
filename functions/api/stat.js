// 匿名統計：只把次數加起來，不存是誰。沒有帳號、裝置編號、IP。給 boss.html 的儀表板看。
//   { t: 'u', fresh }                 今天第一次打開（手機自己記得今天報過了），fresh＝第一次玩
//   { t: 'g', m: 's', i, h, r, s }    通關模式一場：第幾關、主角、有沒有贏、幾秒
//   { t: 'g', m: 'e', h, w, s }       無限模式一場：打倒幾位魔王
// 資料表 st：d 日期（台灣）、k 項目、n 次數、v 另一個加總。u 玩家(v 新玩家)、g 場數(v 秒)、s12 第 12 關(v 贏)、hs:joy 通關用九億(v 贏)、he:joy 無限用九億(v 魔王)、e 無限(v 魔王)、b0～b4 無限撐到 0-4、5-9、10-14、15-19、20 以上
import { J, now } from './rank.js';
const CAP = 20000; let ready, min = 0, seen = new Map();   // 一天最多記幾筆，免得被人狂灌、用光資料庫的免費額度
export const day = (t = now()) => new Date((t + 28800) * 1000).toISOString().slice(0, 10);
export const init = db => ready ||= db.prepare('CREATE TABLE IF NOT EXISTS st (d TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, v INTEGER NOT NULL, PRIMARY KEY (d, k)) WITHOUT ROWID').run().catch(e => { ready = null; throw e; });
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'POST') return J({ err: 'method' }, 405);
  const from = request.headers.get('origin'); if (from && from !== new URL(request.url).origin) return J({ err: 'origin' }, 403);
  const m = now() / 60 | 0, ip = request.headers.get('cf-connecting-ip') || ''; if (m !== min) { min = m; seen = new Map(); } const c = (seen.get(ip) || 0) + 1; seen.set(ip, c); if (c > 30) return J({ err: 'slow' }, 429);   // 只在記憶體裡數一分鐘，不存下來
  let q; try { const t = await request.text(); q = t.length < 200 ? JSON.parse(t) : null; } catch {} const L = [];
  if (q?.t === 'u') L.push(['u', q.fresh ? 1 : 0]);
  else if (q?.t === 'g' && /^[a-z]{2,16}$/.test(q.h) && int(q.s, 1, 36000)) {
    if (q.m === 's' && int(q.i, 1, 200)) { const w = q.r === 'w' ? 1 : 0; L.push(['g', q.s], ['s' + q.i, w], ['hs:' + q.h, w]); }
    if (q.m === 'e' && int(q.w, 0, 999)) L.push(['g', q.s], ['e', q.w], ['he:' + q.h, q.w], ['b' + Math.min(4, q.w / 5 | 0), 0]);
  }
  if (!L.length) return J({ err: 'bad' }, 400);
  try {
    await init(db); const d = day(), a = await db.prepare("SELECT SUM(n) n FROM st WHERE d = ? AND k IN ('u', 'g')").bind(d).first(); if (a.n > CAP) return J({ ok: 0 });
    await db.batch(L.map(([k, v]) => db.prepare('INSERT INTO st (d, k, n, v) VALUES (?1, ?2, 1, ?3) ON CONFLICT (d, k) DO UPDATE SET n = n + 1, v = v + ?3').bind(d, k, v))); return J({ ok: 1 });
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
