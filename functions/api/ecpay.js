// 綠界的付款結果通知（ReturnURL）。檢查碼、商店代號、金額都對才開通，然後一定要回 1|OK，不然綠界會一直重送
import { init, setup, good, settle } from './pay.js';
const T = (s, status = 200) => new Response(s, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
export async function onRequest({ request, env }) {
  const db = env.DB, E = setup(env); if (!db || !E || request.method !== 'POST') return T('0|off', 404);
  try {
    const t = await request.text(); if (t.length > 6000) return T('0|bad', 400); const o = Object.fromEntries(new URLSearchParams(t)); if (!await good(o, E)) return T('0|CheckMacValue', 400);
    if (o.RtnCode === '1' && o.SimulatePaid !== '1') { await init(db); if (!await settle(db, String(o.MerchantTradeNo), Number(o.TradeAmt))) console.error('找不到這筆或金額不對', o.MerchantTradeNo, o.TradeAmt); }   // 模擬付款沒有真的收到錢，不開通
    return T('1|OK');
  } catch (e) { console.error(e); return T('0|error', 500); }
}
