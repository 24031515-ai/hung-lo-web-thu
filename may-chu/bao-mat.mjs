import crypto from 'node:crypto';import {promisify} from 'node:util';import {C} from './cau-hinh.mjs';import {q} from './db.mjs';
const scrypt=promisify(crypto.scrypt);
export class Loi extends Error{constructor(ma,vi,en){super(vi);this.ma=ma;this.song=[vi,en||vi]}}
export const loi=(ma,vi,en)=>{throw new Loi(ma,vi,en)};
export const bang=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)};
export const hmac=(s,k=C.khoa)=>crypto.createHmac('sha256',k).update(s).digest('hex');
export const rnd=n=>{const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let s='';while(s.length<n){const b=crypto.randomBytes(1)[0];if(b<248)s+=a[b%31]}return s};
export const the=n=>crypto.randomBytes(n||32).toString('base64url');
export async function bamMK(m){const s=crypto.randomBytes(16);return 's2$'+s.toString('hex')+'$'+(await scrypt(m.normalize('NFC'),s,64,{N:32768,r:8,p:1,maxmem:64e6})).toString('hex')}
export async function dungMK(m,b){const [,s,h]=(b||'').split('$');const r=await scrypt(String(m).normalize('NFC'),Buffer.from(s||'00','hex'),64,{N:32768,r:8,p:1,maxmem:64e6});return !!h&&bang(r.toString('hex'),h)}
export const matKhauYeu=m=>m.length<12?'Mật khẩu cần từ 12 ký tự.':new Set(m).size<6?'Mật khẩu lặp quá nhiều ký tự.':'';
/* Vé ký: khách giữ trong cookie, máy chủ kiểm chữ ký nên không sửa được */
export const kyVe=(loai,...p)=>{const s=p.join('.');return s+'.'+hmac(loai+'|'+s).slice(0,43)};
export const doVe=(loai,v)=>{const i=String(v||'').lastIndexOf('.');if(i<1)return null;const s=v.slice(0,i);return bang(hmac(loai+'|'+s).slice(0,43),v.slice(i+1))?s.split('.'):null};
/* Giới hạn số lần, giữ trong bộ nhớ của tiến trình máy chủ */
const dem=new Map();setInterval(()=>{const n=Date.now();for(const [k,v] of dem)if(v.het<n)dem.delete(k)},6e4).unref();
export function gioiHan(k,toiDa,giay){const n=Date.now();let v=dem.get(k);if(!v||v.het<n)dem.set(k,v={so:0,het:n+giay*1e3});if(++v.so>toiDa){const p=Math.ceil((v.het-n)/6e4);loi(429,`Bạn đã thử nhiều lần. Vui lòng chờ ${p} phút.`,`Too many attempts. Please wait ${p} minute(s).`)}}
export const boGioiHan=k=>dem.delete(k);
/* Quyền giao được cho nhân viên. Tài khoản, nhật ký và công tắc mở bán chỉ dành cho quản trị viên. */
export const QUYEN={don:'Duyệt đơn, gửi lại email',doi_soat:'Đối soát tiền về',hoan_tien:'Từ chối phục vụ và hoàn tiền',ho_chieu:'Cấp sổ, duyệt dấu, trao quà',hoi_thoai:'Trả lời khách',danh_gia:'Duyệt đánh giá',lich_gia:'Sửa lịch, giá, ưu đãi',noi_dung:'Biên tập nội dung',bao_cao:'Xem doanh thu, xuất Excel'};
export const duoc=(u,k)=>!!u&&(u.vai==='quan_tri'||(k!=='quan_tri'&&u.quyen.includes(k)));
export const can=(u,k)=>{if(!duoc(u,k))loi(403,'Tài khoản của bạn không có quyền làm việc này.')};
export async function moPhien(id){const t=the();await q("insert into phien(bam,nguoi_dung_id,het_han) values($1,$2,now()+interval '12 hours')",[hmac(t),id]);return t}
export const nguoi=async t=>t?(await q('select u.id,u.ten,u.email,u.vai,u.quyen,u.phai_doi from phien p join nguoi_dung u on u.id=p.nguoi_dung_id where p.bam=$1 and p.het_han>now() and u.hoat_dong',[hmac(t)]))[0]||null:null;
export const cheEmail=e=>String(e).replace(/^(.).*(@.*)$/,'$1***$2');
