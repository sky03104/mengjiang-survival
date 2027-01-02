// 綠界全方位金流（信用卡、ApplePay）。文件：綠界 gw_p110「信用卡介接技術文件」
//   start { no, pass }  準備付款：回傳要送去綠界的表單。沒設定金鑰就回 manual，遊戲改用人工開通
//   check { no, pass }  主動問綠界付了沒（通知沒送到時的備案）
// 付款通知在 ecpay.js。環境變數（Cloudflare 的 Variables and Secrets，不可以寫進程式庫）：
//   ECPAY_ID 商店代號、ECPAY_KEY HashKey、ECPAY_IV HashIV、ECPAY_STAGE 填 1 是綠界測試環境（不會真的扣款）
// 資料表 skt：每按一次付款一列。trade 交易編號、no 取貨碼、amt 金額、paid 付款時間、q 上次問綠界的時間
import { J, now, idOf } from './rank.js';
import { init as skinInit, ITEM, openOrder } from './skin.js';
let ready; const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const init = async db => { await skinInit(db); await (ready ||= db.prepare('CREATE TABLE IF NOT EXISTS skt (trade TEXT PRIMARY KEY, no TEXT NOT NULL, amt INTEGER NOT NULL, at INTEGER NOT NULL, paid INTEGER, q INTEGER)').run().catch(e => { ready = null; throw e; })); };
export const setup = env => env.ECPAY_ID && env.ECPAY_KEY && env.ECPAY_IV ? { id: String(env.ECPAY_ID).trim(), key: String(env.ECPAY_KEY).trim(), iv: String(env.ECPAY_IV).trim(), stage: env.ECPAY_STAGE === '1', host: env.ECPAY_HOST || `https://payment${env.ECPAY_STAGE === '1' ? '-stage' : ''}.ecpay.com.tw` } : null;
export async function mac(o, E) {   // 檢查碼：照名稱排序（不分大小寫）、前後加金鑰、.NET 式網址編碼、小寫、SHA256、大寫
  const L = Object.keys(o).filter(k => k !== 'CheckMacValue').sort((a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); return a < b ? -1 : a > b ? 1 : 0; });
  const s = encodeURIComponent(`HashKey=${E.key}&${L.map(k => `${k}=${o[k]}`).join('&')}&HashIV=${E.iv}`).replace(/%20/g, '+').replace(/'/g, '%27').replace(/~/g, '%7e').toLowerCase();
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}
export async function good(o, E) { const a = await mac(o, E), b = String(o.CheckMacValue || '').trim().toUpperCase(); let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 && o.MerchantID === E.id; }
export async function settle(db, trade, amt) {   // 確定付款了：記下來並開通。重複呼叫沒關係
  const t = await db.prepare('SELECT no, amt FROM skt WHERE trade = ?').bind(trade).first(); if (!t || t.amt !== amt) return false;
  await db.prepare('UPDATE skt SET paid = ? WHERE trade = ? AND paid IS NULL').bind(now(), trade).run(); await openOrder(db, t.no); return true;
}
export async function probe(E) {   // 金鑰對不對：查一筆不存在的交易，綠界回的檢查碼對得起來就是對的。不會產生訂單
  const o = { MerchantID: E.id, MerchantTradeNo: 'MJCHECK' + Date.now().toString(36).toUpperCase(), TimeStamp: String(now()) }; o.CheckMacValue = await mac(o, E);
  const r = await fetch(E.host + '/Cashier/QueryTradeInfo/V5', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o), signal: AbortSignal.timeout(8000) });
  const d = Object.fromEntries(new URLSearchParams(await r.text())); return !!d.TradeStatus && d.TradeStatus !== '10200073' && await good(d, E);
}
async function ask(E, trade) {
  const o = { MerchantID: E.id, MerchantTradeNo: trade, TimeStamp: String(now()) }; o.CheckMacValue = await mac(o, E);
  const r = await fetch(E.host + '/Cashier/QueryTradeInfo/V5', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o), signal: AbortSignal.timeout(8000) });
  const d = Object.fromEntries(new URLSearchParams(await r.text())); return await good(d, E) && d.MerchantTradeNo === trade ? d : null;
}
export async function onRequest({ request, env }) {
  const db = env.DB; if (!db) return J({ err: 'off' }, 503); if (request.method !== 'POST') return J({ err: 'method' }, 405);
  const site = new URL(request.url).origin, from = request.headers.get('origin'); if (from && from !== site) return J({ err: 'origin' }, 403);
  let q; try { const t = await request.text(); q = t.length < 300 ? JSON.parse(t) : null; } catch {} if (!q || !/^[2-9a-hjkmnp-z]{8}$/.test(q.no) || !/^[2-9a-hjkmnp-z]{24}$/.test(q.pass)) return J({ err: 'bad' }, 400);
  const E = setup(env); if (!E) return J({ err: 'manual' });
  try {
    await init(db); const o = await db.prepare('SELECT pack, pass, paid FROM sko WHERE no = ?').bind(q.no).first(); if (!o || o.pass !== await idOf('pass:' + q.pass)) return J({ err: 'none' }, 404); if (o.paid) return J({ ok: 1, paid: 1 });
    if (q.op === 'start') {
      const I = ITEM[o.pack]; if (!I) return J({ err: 'off' }, 503); const n = await db.prepare('SELECT COUNT(*) n FROM skt WHERE no = ?').bind(q.no).first(); if (n.n >= 20) return J({ err: 'busy' }, 429);
      const trade = 'MJ' + q.no.toUpperCase() + [...crypto.getRandomValues(new Uint8Array(6))].map(x => ABC[x % 31]).join(''), tw = new Date(Date.now() + 288e5).toISOString();
      const f = { MerchantID: E.id, MerchantTradeNo: trade, MerchantTradeDate: `${tw.slice(0, 10).replaceAll('-', '/')} ${tw.slice(11, 19)}`, PaymentType: 'aio', TotalAmount: String(I.price), TradeDesc: '萌將生存造型包', ItemName: `萌將生存 ${I.name}`, ReturnURL: site + '/api/ecpay', ClientBackURL: site + (request.headers.get('x-mj-from') === 'itch' ? '/paid.html' : '/?paid'), ChoosePayment: 'ALL', IgnorePayment: 'WebATM#ATM#CVS#BARCODE#TWQR#BNPL', EncryptType: '1' }; f.CheckMacValue = await mac(f, E);
      await db.batch([db.prepare('INSERT INTO skt (trade, no, amt, at) VALUES (?, ?, ?, ?)').bind(trade, q.no, I.price, now()), db.prepare('UPDATE sko SET price = ? WHERE no = ? AND paid IS NULL').bind(I.price, q.no)]);
      return J({ url: E.host + '/Cashier/AioCheckOut/V5', f });
    }
    if (q.op === 'check') {
      const L = (await db.prepare('SELECT trade FROM skt WHERE no = ?1 AND paid IS NULL AND (q IS NULL OR q < ?2) ORDER BY at DESC LIMIT 3').bind(q.no, now() - 12).all()).results;
      for (const { trade } of L) { await db.prepare('UPDATE skt SET q = ? WHERE trade = ?').bind(now(), trade).run(); const d = await ask(E, trade).catch(e => { console.error('問綠界失敗', e); return null; }); if (d?.TradeStatus === '1' && await settle(db, trade, Number(d.TradeAmt))) return J({ ok: 1, paid: 1 }); }
      return J({ ok: 1, paid: 0 });
    }
    return J({ err: 'bad' }, 400);
  } catch (e) { console.error(e); return J({ err: 'server' }, 500); }
}
