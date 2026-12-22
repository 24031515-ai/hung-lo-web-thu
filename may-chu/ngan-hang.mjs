// VietQR, SePay, thời tiết: các dịch vụ ngoài, tách riêng để dễ thay.
import QR from 'qrcode';import crypto from 'node:crypto';import {C} from './cau-hinh.mjs';import {bang} from './bao-mat.mjs';
const o=(t,v)=>t+String(v.length).padStart(2,'0')+v;
export function crc16(s){let c=0xffff;for(const b of Buffer.from(s)){c^=b<<8;for(let i=0;i<8;i++)c=c&0x8000?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff}return c.toString(16).toUpperCase().padStart(4,'0')}
/* Chuẩn EMVCo/VietQR. Có số tiền và nội dung thì là mã một lần (12), không thì là mã tĩnh (11). */
export function vietQR({bin,so},tien,nd){const s=o('00','01')+o('01',tien?'12':'11')+o('38',o('00','A000000727')+o('01',o('00',bin)+o('01',so))+o('02','QRIBFTTA'))+o('53','704')+(tien?o('54',String(tien)):'')+o('58','VN')+(nd?o('62',o('08',nd)):'')+'6304';return s+crc16(s)}
export function qrSvg(s){const m=QR.create(s,{errorCorrectionLevel:'M'}).modules,n=m.size;let d='';for(let y=0;y<n;y++)for(let x=0;x<n;){if(!m.get(y,x)){x++;continue}let k=x;while(k<n&&m.get(y,k))k++;d+=`M${x} ${y}h${k-x}v1h${x-k}z`;x=k}return {n,d}}
/* SePay: X-SePay-Signature: sha256=<hex>, HMAC-SHA256 của "<X-SePay-Timestamp>.<nội dung gốc>" */
export function dungSepay(raw,ky,ts){if(!/^\d{9,11}$/.test(ts||'')||Math.abs(Date.now()/1e3-ts)>300)return false;return bang('sha256='+crypto.createHmac('sha256',C.sepay).update(ts+'.').update(raw).digest('hex'),String(ky||''))}
export const maDonTrong=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').match(/HL\d{6}[A-HJKMNP-Z2-9]{4}/)?.[0]||null;
let tt={luc:0,dl:null,thu:0};
export async function thoiTiet(){const c=C.thoiTiet;if(c.loai!=='open-meteo'||!c.vi||!c.kinh)return null;const n=Date.now();if(n-tt.luc>18e5&&n-tt.thu>3e5){tt.thu=n;try{const g=c.khoa?'https://customer-api.open-meteo.com':'https://api.open-meteo.com',r=await fetch(`${process.env.THOI_TIET_GOC||g}/v1/forecast?latitude=${encodeURIComponent(c.vi)}&longitude=${encodeURIComponent(c.kinh)}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code&timezone=Asia%2FHo_Chi_Minh${c.khoa?'&apikey='+encodeURIComponent(c.khoa):''}`,{signal:AbortSignal.timeout(4000)});const j=await r.json();if(!r.ok||typeof j.current?.temperature_2m!=='number')throw new Error('dữ liệu lạ');tt.dl={do:j.current.temperature_2m,am:j.current.relative_humidity_2m,mua:j.current.precipitation,ma:j.current.weather_code};tt.luc=n}catch(x){console.error('Thời tiết:',x.message)}}
 return tt.dl?{...tt.dl,luc:tt.luc,cu:n-tt.luc>54e5}:null}
