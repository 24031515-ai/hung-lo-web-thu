import pg from 'pg';import fs from 'node:fs';import path from 'node:path';import {C,GOC} from './cau-hinh.mjs';
pg.types.setTypeParser(20,Number);pg.types.setTypeParser(1082,s=>s);pg.types.setTypeParser(1083,s=>s.slice(0,5));
export const be=new pg.Pool({connectionString:C.db,max:12,keepAlive:true,connectionTimeoutMillis:6000});be.on('error',x=>console.error('CSDL:',x.message));
/* Kết nối đứt đúng lúc đang được dùng: phải có người nghe sự kiện này, nếu không cả máy chủ web dừng theo */
be.on('connect',c=>c.on('error',()=>{}));
export const cho=ms=>new Promise(k=>setTimeout(k,ms)),matKetNoi=x=>/^(08...|57P0[1-3]|53300|ECONN\w+|ETIMEDOUT|EPIPE|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH)$/.test(x?.code||'')||/Connection terminated|trying to connect|connection error|not queryable/i.test(x?.message||'');
/* Cơ sở dữ liệu chập chờn thì lệnh chỉ đọc được thử lại; lệnh ghi thì không, để khỏi ghi hai lần */
export const q=async(s,p)=>{for(let i=1;;i++)try{return (await be.query(s,p)).rows}catch(x){if(i>3||!matKetNoi(x)||!/^\s*select\b/i.test(s))throw x;await cho(200*i*i)}};
/* Giao dịch: lỗi ở giữa thì hoàn nguyên toàn bộ */
export async function gd(f){const c=await be.connect();let hong;try{await c.query('begin');const r=await f(async(s,p)=>(await c.query(s,p)).rows);await c.query('commit');return r}catch(x){if(matKetNoi(x))hong=x;else await c.query('rollback').catch(e=>{hong=e});throw x}finally{c.release(hong)}}
export const lay=async(k,md=null,Q=q)=>(await Q('select gia_tri v from he_thong where khoa=$1',[k]))[0]?.v??md;
export const dat=(k,v,Q=q)=>Q('insert into he_thong(khoa,gia_tri) values($1,$2) on conflict(khoa) do update set gia_tri=$2,sua_luc=now()',[k,JSON.stringify(v)]);
export async function nangCap(){const c=await be.connect();try{await c.query('select pg_advisory_lock(727001)');await c.query('create table if not exists nang_cap(ten text primary key, luc timestamptz not null default now())');const co=new Set((await c.query('select ten from nang_cap')).rows.map(x=>x.ten)),moi=[];
 for(const f of fs.readdirSync(path.join(GOC,'csdl')).filter(x=>x.endsWith('.sql')).sort())if(!co.has(f)){await c.query('begin');try{await c.query(fs.readFileSync(path.join(GOC,'csdl',f),'utf8'));await c.query('insert into nang_cap(ten) values($1)',[f]);await c.query('commit')}catch(x){await c.query('rollback');throw new Error(f+': '+x.message)}moi.push(f)}
 // Cơ sở dữ liệu nhớ mình thuộc bản thử hay bản thật, để không bao giờ lẫn hai loại dữ liệu
 await c.query("insert into he_thong(khoa,gia_tri) values('che_do',$1) on conflict do nothing",[JSON.stringify(C.cheDo)]);return moi}finally{await c.query('select pg_advisory_unlock(727001)').catch(()=>{});c.release()}}
export async function kiemCheDo(){const v=await lay('che_do');if(v!==C.cheDo)throw new Error(`Cơ sở dữ liệu này là dữ liệu "${v}" nhưng CHE_DO=${C.cheDo}. Hãy dùng cơ sở dữ liệu riêng cho từng chế độ.`)}
