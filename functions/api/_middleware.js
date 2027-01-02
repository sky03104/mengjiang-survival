// itch.io 版的門房。itch 版的遊戲放在 itch.io 的網址上，連過來會被當成別的網站擋掉；這裡只放行下面兩個網址，而且只能用玩家會用到的五支。
// 後台（boss）、統計（stat）、綠界通知（ecpay）不放行，照原本的規則。同網站的連線原封不動往下走。
// 注意：itch.io 上所有網頁遊戲共用同一個網址，所以這裡擋得住一般網站，分不出是不是我們的遊戲。真正的保護是每個人自己的鑰匙（token、雲端碼、通行碼），伺服器沒有「列出別人資料」的功能。
const ITCH = new Set(['https://html-classic.itch.zone', 'https://html.itch.zone']), OPEN = /^\/api\/(rank|save|skin|pay|ann)$/;
export async function onRequest(ctx) {
  const { request } = ctx, from = request.headers.get('origin'), u = new URL(request.url), h = new Headers(request.headers); h.delete('x-mj-from');   // 這個記號只有我們自己能加
  if (!from || !ITCH.has(from) || !OPEN.test(u.pathname)) return ctx.next(new Request(request, { headers: h }));
  const cors = { 'access-control-allow-origin': from, vary: 'Origin' };
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET, POST, DELETE', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
  h.set('origin', u.origin); h.set('x-mj-from', 'itch'); const r = await ctx.next(new Request(request, { headers: h })), o = new Response(r.body, r); for (const k in cors) o.headers.set(k, cors[k]); return o;
}
