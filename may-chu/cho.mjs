// TRANG CHỜ: hiện khi máy chủ đang khởi động hoặc nơi thuê báo lỗi 502, tự mở lại sau vài giây
import crypto from 'node:crypto';
const LENH='setTimeout(()=>location.reload(),3000)';
const TRANG=en=>`<!DOCTYPE html><html lang="${en?'en':'vi'}"><head><meta charset="utf-8"><title>${en?'Opening the village gate':'Cổng làng đang mở'}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><noscript><meta http-equiv="refresh" content="3"></noscript><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F3EFE3;color:#2E241E;font:18px/1.6 "Be Vietnam Pro",system-ui,sans-serif}main{max-width:28rem;padding:2rem;text-align:center}h1{font:600 1.7rem/1.3 "Noto Serif",Georgia,serif;margin:1rem 0 .5rem}p{margin:.5rem 0}svg{width:110px;color:#8D211F}</style></head><body><main role="status"><svg viewBox="0 0 110 80" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 34c14 0 22-8 28-18h38c6 10 14 18 28 18M20 34v40M90 34v40M36 74V50a19 19 0 0 1 38 0v24M8 74h94M55 16V6"/></svg><h1>${en?'The village gate is opening':'Cổng làng đang mở'}</h1><p>${en?'The page will appear by itself in a few seconds.':'Trang sẽ tự hiện sau ít giây.'}</p><p>${en?'Still waiting after two minutes? Check your connection, then open the link again.':'Nếu quá hai phút chưa vào được, bạn kiểm tra mạng rồi mở lại link.'}</p></main><script>${LENH}</script></body></html>`;
const CSP=`default-src 'none';style-src 'unsafe-inline';script-src 'sha256-${crypto.createHash('sha256').update(LENH).digest('base64')}';base-uri 'none';frame-ancestors 'none'`;
const DAU={'content-type':'text/html; charset=utf-8','cache-control':'no-store','content-security-policy':CSP,'retry-after':'3'};
/* Máy chủ đã mở cổng nhưng chưa nối xong cơ sở dữ liệu */
export function traCho(q,res){const u=String(q.url),en=q.headers['x-lang']==='en'||u.startsWith('/en');q.resume();
 if(u.startsWith('/api/')){res.writeHead(503,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','retry-after':'3'});return res.end(JSON.stringify({ok:false,loi:en?'The server is starting. Please try again in a few seconds.':'Máy chủ đang khởi động. Bạn thử lại sau vài giây nhé.'}))}
 res.writeHead(503,DAU);res.end(q.method==='HEAD'?undefined:TRANG(en))}
/* Chạy trong trình duyệt của khách đã từng vào web: gặp 502 thì thử lại, chưa được thì hiện trang chờ. Không lưu trang, không đụng tới dữ liệu */
export const CANH_CONG=`const T=${JSON.stringify([TRANG(false),TRANG(true)])},DAU=${JSON.stringify(DAU)},cho=ms=>new Promise(k=>setTimeout(k,ms));
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.mode!=='navigate'||q.method!=='GET'||u.origin!==location.origin||/^\\/(api|tep|anh|am|phim|tinh)\\//.test(u.pathname))return;
 e.respondWith((async()=>{for(const ms of [0,700,1500]){if(ms)await cho(ms);const r=await fetch(q).catch(()=>null);if(r&&![502,503,504].includes(r.status))return r}
  return new Response(T[u.pathname.startsWith('/en')?1:0],{status:503,headers:DAU})})())});
`;
