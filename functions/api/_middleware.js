// 2.0 上線前暫時用：正式版只開後台和匿名統計。上線那天把這個檔案刪掉
export const onRequest = c => /^\/api\/(boss|stat)$/.test(new URL(c.request.url).pathname) ? c.next() : new Response('{"err":"off"}', { status: 404, headers: { 'content-type': 'application/json' } });
