// 首頁的公告跑馬燈。GET 回現在該播的那幾則：後台按了「公告」，而且今天在開始日和結束日之間（台灣時間，兩天都算）
// 新增、修改、開始、結束都在 boss.js（要鑰匙）。資料表 ann：txt 內容、a 開始日、b 結束日、run 有沒有按「公告」
import { J, now } from './rank.js';
import { day } from './stat.js';
let ready;
export const init = db => ready ||= db.prepare('CREATE TABLE IF NOT EXISTS ann (id INTEGER PRIMARY KEY AUTOINCREMENT, txt TEXT NOT NULL, a TEXT NOT NULL, b TEXT NOT NULL, run INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)').run().catch(e => { ready = null; throw e; });
export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'GET') return J({ err: 'method' }, 405);
  try { await init(db); const d = day(now()), r = await db.prepare('SELECT txt FROM ann WHERE run = 1 AND a <= ?1 AND b >= ?1 ORDER BY id LIMIT 20').bind(d).all(); return J({ list: r.results.map(x => x.txt) }); } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
