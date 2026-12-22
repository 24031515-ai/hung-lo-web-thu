// Sao lưu và khôi phục ngay trong trang quản trị, và giữ tệp tải lên trong cơ sở dữ liệu.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import zlib from 'node:zlib';import crypto from 'node:crypto';import {Readable} from 'node:stream';import {pipeline} from 'node:stream/promises';
import {q,gd,be,lay,dat} from './db.mjs';import {C} from './cau-hinh.mjs';import * as M from './bao-mat.mjs';import {quanTriTuCauHinh} from './khoi-tao.mjs';import {xoaNho} from './cong-khai.mjs';
const {loi,Loi}=M,PHAN=1<<20;
/* Thứ tự theo khóa ngoại. Riêng don.thuong_id trỏ vòng lại nên ghi sau cùng */
export const BANG=['he_thong','nguoi_dung','suat','ngay_nghi','gia','tram','don','don_lich_su','thanh_toan','hoan_tien','du_khach','ho_chieu','tien_trinh','thuong','danh_gia','bai','bai_lich_su','tin','nguon','tu_lieu','hoi_dap','hoi_thoai','tin_nhan','ghi_chu','thu','luot','nhat_ky'],BO_QUA=['phien','otp','nang_cap','tu_lieu_tep'];
const quanTri=async r=>{const u=await M.nguoi(r.ck.qt);if(!u||u.phai_doi)loi(401,'Hãy đăng nhập lại.');M.can(u,'quan_tri');return u},nk=(Q,u,viec,ct='')=>Q('insert into nhat_ky(nguoi_dung_id,viec,chi_tiet) values($1,$2,$3)',[u,viec,ct]);

/* ===== TỆP TẢI LÊN ===== */
export async function giuTep(Q,ten,raw){for(let i=0;i*PHAN<raw.length;i++)await Q('insert into tu_lieu_tep values($1,$2,$3)',[ten,i,raw.subarray(i*PHAN,(i+1)*PHAN)])}
export const tongTep=async()=>(await q('select coalesce(sum(octet_length(du_lieu)),0)::bigint n from tu_lieu_tep'))[0].n;
/* Ổ đĩa chỉ là bản chép tạm. Thiếu thì lấy lại từ cơ sở dữ liệu */
const dangLay=new Map();
export async function coTep(ten){const f=path.join(C.kho,ten);if(fs.existsSync(f))return;let p=dangLay.get(ten);if(!p){p=(async()=>{const n=(await q('select count(*)::int n from tu_lieu_tep where tep=$1',[ten]))[0].n;if(!n)return;await fs.promises.mkdir(C.kho,{recursive:true});const tam=f+'.'+process.pid+'.tam',h=await fs.promises.open(tam,'w',0o644);try{for(let i=0;i<n;i++)await h.writeFile((await q('select du_lieu d from tu_lieu_tep where tep=$1 and phan=$2',[ten,i]))[0].d)}finally{await h.close()}await fs.promises.rename(tam,f)})().finally(()=>dangLay.delete(ten));dangLay.set(ten,p)}return p}

/* ===== TÌNH TRẠNG ===== */
export async function tinhTrang(){const cuoi=await lay('sao_luu_luc');if(!C.hanCSDL)return {cuoi,het:null,con:null};const het=+(await q('select min(luc) l from nang_cap'))[0].l+C.hanCSDL*864e5;return {cuoi,het,con:Math.max(0,Math.floor((het-Date.now())/864e5))}}

/* ===== SAO LƯU: nén gzip, mỗi dòng một đoạn JSON, dòng cuối ghi tổng để biết tệp có bị cụt không ===== */
async function* dong(){const c=await be.connect();let tong=0;try{await c.query('begin isolation level repeatable read read only');const Q=async(s,p)=>(await c.query(s,p)).rows;
 yield JSON.stringify({hungLo:1,cheDo:C.cheDo,nangCap:(await Q('select ten from nang_cap order by ten')).map(x=>x.ten),luc:new Date().toISOString()})+'\n';
 for(const b of BANG){const ds=await Q(`select (to_jsonb(t)${b==='don'?"-'thuong_id'":''})::text j from ${b} t`);tong+=ds.length;for(let i=0;i<ds.length;i+=200)yield `{"b":"${b}","d":[${ds.slice(i,i+200).map(x=>x.j).join(',')}]}\n`}
 yield JSON.stringify({thuong:await Q('select id,thuong_id t from don where thuong_id is not null')})+'\n';
 for(const {tep} of await Q('select tep from tu_lieu order by id')){if(!/^[\w-]+\.\w+$/.test(tep))continue;const n=(await Q('select count(*)::int n from tu_lieu_tep where tep=$1',[tep]))[0].n;
  if(n)for(let i=0;i<n;i++){tong++;yield JSON.stringify({tep,phan:i,d:(await Q('select du_lieu d from tu_lieu_tep where tep=$1 and phan=$2',[tep,i]))[0].d.toString('base64')})+'\n'}
  else if(fs.existsSync(path.join(C.kho,tep))){let i=0;for await(const d of fs.createReadStream(path.join(C.kho,tep),{highWaterMark:PHAN})){tong++;yield JSON.stringify({tep,phan:i++,d:d.toString('base64')})+'\n'}}}
 yield JSON.stringify({het:true,tong})+'\n'}finally{await c.query('rollback').catch(()=>{});c.release()}}
export async function saoLuu(r){const u=await quanTri(r),t=new Date(Date.now()+7*36e5).toISOString().slice(0,16).replace('T','-').replace(':','h');
 r.res.writeHead(200,{'content-type':'application/octet-stream','content-disposition':`attachment; filename="hung-lo-sao-luu${C.thu?'-BAN-THU':''}-${t}.hunglo"`,'cache-control':'no-store'});
 await pipeline(Readable.from(dong()),zlib.createGzip(),r.res);await dat('sao_luu_luc',Date.now());await nk(q,u.id,'Tải bản sao lưu')}

/* ===== KHÔI PHỤC: làm trong một giao dịch, hỏng ở đâu thì dữ liệu cũ vẫn nguyên ===== */
async function* tungDong(f){let du=Buffer.alloc(0);const s=fs.createReadStream(f),g=zlib.createGunzip();s.on('error',x=>g.destroy(x));try{for await(const d of s.pipe(g)){let a=0,i;const b=du.length?Buffer.concat([du,d]):d;while((i=b.indexOf(10,a))>=0){yield b.subarray(a,i).toString();a=i+1}du=b.subarray(a)}if(du.length)yield du.toString()}finally{s.destroy()}}
export async function khoiPhuc(r){const u=await quanTri(r),tam=path.join(os.tmpdir(),'hl-kp-'+crypto.randomBytes(8).toString('hex'));if(+r.req.headers['content-length']>8e8)loi(413,'Tệp quá lớn.');
 try{await pipeline(r.req,fs.createWriteStream(tam,{mode:0o600}));let n=0,xong=false;
  await gd(async Q=>{let dau=true;for await(const l of tungDong(tam)){let o;try{o=JSON.parse(l)}catch(e){loi(400,'Đây không phải tệp sao lưu của website Hùng Lô.')}
    if(dau){if(o.hungLo!==1)loi(400,'Đây không phải tệp sao lưu của website Hùng Lô.');if(o.cheDo!==C.cheDo)loi(400,`Tệp này từ ${o.cheDo==='thu'?'bản thử':'bản thật'}, còn website đang là ${C.thu?'bản thử':'bản thật'}. Hai loại dữ liệu không được trộn.`);const co=new Set((await Q('select ten from nang_cap')).map(x=>x.ten));if(!o.nangCap.every(x=>co.has(x)))loi(400,'Tệp sao lưu mới hơn website này. Hãy cập nhật website trước.');await Q(`truncate ${[...BANG,'phien','otp','tu_lieu_tep'].join(',')} cascade`);dau=false;continue}
    if(o.het){if(o.tong!==n)loi(400,'Tệp sao lưu bị thiếu dữ liệu.');xong=true;break}
    if(o.b){if(!BANG.includes(o.b))loi(400,'Tệp sao lưu có phần lạ.');await Q(`insert into ${o.b} select * from jsonb_populate_recordset(null::${o.b},$1::jsonb)`,[JSON.stringify(o.d)]);n+=o.d.length}
    else if(o.thuong)await Q('update don d set thuong_id=x.t from jsonb_to_recordset($1::jsonb) x(id text,t int) where x.id=d.id',[JSON.stringify(o.thuong)]);
    else if(o.tep){await Q('insert into tu_lieu_tep values($1,$2,$3)',[o.tep,o.phan,Buffer.from(o.d,'base64')]);n++}}
   if(!xong)loi(400,'Tệp sao lưu bị cụt, có thể do tải về chưa xong.');
   for(const {t,c} of await Q("select table_name t,column_name c from information_schema.columns where table_schema='public' and column_default like 'nextval(%'"))await Q(`select setval(pg_get_serial_sequence($1,$2),(select coalesce(max(${c}),0)+1 from ${t}),false)`,[t,c]);
   await nk(Q,null,'Khôi phục từ bản sao lưu',u.email)})}
 catch(x){if(x instanceof Loi)throw x;console.error('Khôi phục:',x.message);loi(400,'Không khôi phục được. Dữ liệu đang có vẫn giữ nguyên. '+(/^Z_/.test(x.code||'')?'Tệp bị hỏng, hoặc không phải tệp sao lưu của website Hùng Lô.':'Bạn thử lại, hoặc dùng một bản sao lưu khác.'))}
 finally{await fs.promises.rm(tam,{force:true})}
 xoaNho();await quanTriTuCauHinh();return {}}
