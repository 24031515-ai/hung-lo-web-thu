// Nạp chính mã giao diện mà trình duyệt dùng, để máy chủ dựng HTML đọc được và tính tiền bằng cùng một hàm.
import vm from 'node:vm';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {GOC,C} from './cau-hinh.mjs';
const D=path.join(GOC,'giao-dien'),rd=f=>fs.readFileSync(path.join(D,f),'utf8');
export const CHUNG=['vong.js','art.js','data.js','chung.js','khach.js','dat.js','khung.js'];
export const G=vm.createContext({rnd:()=>'',console,Intl,URL,crypto:crypto.webcrypto,TextEncoder});
for(const f of CHUNG)vm.runInContext(rd(f),G,{filename:f});
const bo=(ds)=>{const s=ds.map(rd).join('\n');return {s,v:crypto.createHash('sha256').update(s).digest('hex').slice(0,12)}};
export const TINH={'khach.js':bo([...CHUNG,'trinh-duyet.js']),'quan-tri.js':bo(['vong.js','art.js','data.js','chung.js','quan-tri.js']),'giao-dien.css':bo(['giao-dien.css'])};
/* Dựng một trang. Hàm chạy đồng bộ nên các yêu cầu không lẫn trạng thái của nhau. */
export function dung(pub,lang,r){G.S=G.trong0();Object.assign(G.S,pub,{lang});G.R=r;G.T0={};G.U=0;const k=G.khungTrang();return {...k,than:G.V[r]()}}
export function voi(lang,f){const cu=G.S;G.S=Object.assign(G.trong0(),{lang,thu:C.thu});try{return f(G)}finally{G.S=cu}}
