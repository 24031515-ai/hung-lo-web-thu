/* CHỈ CHẠY TRONG TRÌNH DUYỆT: điều hướng, gọi máy chủ, tạo tệp, âm thanh, sự kiện */
U=9000; // tránh trùng id với tranh máy chủ đã dựng
var $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
var rnd=n=>{const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789',b=new Uint8Array(n);crypto.getRandomValues(b);return [...b].map(x=>a[x%a.length]).join('')};
/* Máy khách chỉ lưu tùy chọn và bản nháp đơn; đơn thật và hộ chiếu nằm trên máy chủ */
var KEY='hung-lo',NHO=['still','trial','draft','quiz','enHint','langSet'];
function luu(){try{const o={};NHO.forEach(k=>o[k]=S[k]);localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
Object.assign(S,JSON.parse($('#dl').textContent));try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
S.toi=undefined;
/* Việc làm lại nhiều lần vẫn ra một kết quả thì tự thử lại khi máy chủ đang khởi động lại. Đặt chỗ có khóa riêng nên không tạo hai đơn */
var LAI=['cong-khai','toi','dat','don/tra','don/mo','chat/xem','thu/hop-thu','ho-chieu/tu-ghi'];
async function goi(p,b){let r;for(let i=0;;i++){let e0=null;try{r=await fetch('/api/'+p,{method:'POST',headers:{'content-type':'application/json','x-lang':S.lang},credentials:'same-origin',body:JSON.stringify(b||{})})}catch(e){e0=e}if((e0||[502,503,504].includes(r.status))&&i<3&&LAI.includes(p)&&navigator.onLine!==false){await new Promise(k=>setTimeout(k,900*2**i));continue}if(!e0)break;throw Object.assign(new Error(_('Mất kết nối. Kiểm tra mạng rồi thử lại.','Connection lost. Check your network and try again.')),{ma:0})}const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.loi||_('Máy chủ đang gặp lỗi. Bạn thử lại sau nhé.','The server has a problem. Please try again later.')),{ma:r.status});return j}
var goiTB=async(p,b)=>{try{return await goi(p,b)}catch(x){thongbao(x.message);return null}};
async function lamMoi(){Object.assign(S,await goi('cong-khai'))}
async function taiToi(){try{const j=await goi('toi');S.don=j.don;S.hc=j.hc;S.toi=1}catch(x){S.toi=null;thongbao(x.message)}}
async function taiTep(ten,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=ten;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3e4);thongbao(_('Đã tạo và gửi tệp tới trình duyệt: ','File created and sent to your browser: ')+ten);return true}
var u8=s=>new TextEncoder().encode(s);
/* PDF thật: mỗi trang là một ảnh JPEG nét cao, nên dấu tiếng Việt luôn đúng */
async function pdf(canvases,wPt){const ps=[];let off=0;const xr=[];const add=b=>{const d=typeof b==='string'?u8(b):b;ps.push(d);off+=d.length};const obj=(n,h,st)=>{xr[n]=off;add(`${n} 0 obj\n${h}\n`);if(st){add('stream\n');add(st);add('\nendstream\n')}add('endobj\n')};
 add('%PDF-1.4\n%\u00e2\u00e3\n');const N=canvases.length;obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${N}/Kids[${rep2(N,i=>`${3+i*3} 0 R`).join(' ')}]>>`);
 for(let i=0;i<N;i++){const c=canvases[i],h=wPt*c.height/c.width,j=new Uint8Array(await (await blobCua(c,'image/jpeg',.92)).arrayBuffer()),s=`q ${wPt} 0 0 ${h.toFixed(2)} 0 0 cm /I Do Q`,k=3+i*3;obj(k,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${wPt} ${h.toFixed(2)}]/Resources<</XObject<</I ${k+1} 0 R>>>>/Contents ${k+2} 0 R>>`);obj(k+1,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>`,j);obj(k+2,`<</Length ${s.length}>>`,u8(s))}
 const x0=off,T=3+N*3;add(`xref\n0 ${T}\n0000000000 65535 f \n${rep2(T-1,i=>String(xr[i+1]).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${T}/Root 1 0 R>>\nstartxref\n${x0}\n%%EOF`);return new Blob(ps,{type:'application/pdf'})}
var blobCua=(c,t,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('canvas')),t||'image/png',q));
var anhSvg=(s,w,h)=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.replace('<svg ',`<svg width="${w}" height="${h}" `))});

function actx(){if(!AT.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AT.ctx=new C;AT.bus=AT.ctx.createGain();AT.bus.connect(AT.ctx.destination)}if(AT.ctx.state==='suspended')AT.ctx.resume();return AT.ctx}
function on(dur,lp){const c=AT.ctx,b=c.createBuffer(1,c.sampleRate*dur,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=c.createBufferSource();s.buffer=b;s.loop=!!lp;return s}
function go(f,t,dur,v,type,out){const c=AT.ctx,o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+dur);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(out||AT.bus);o.start(t);o.stop(t+dur)}
function kPhach(){const c=actx();if(!c)return;const t=c.currentTime,s=on(.05),f=c.createBiquadFilter(),g=c.createGain();f.type='bandpass';f.frequency.value=2300;f.Q.value=4;g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.07);s.connect(f).connect(g).connect(c.destination);s.start(t);go(1500,t,.05,.18,'triangle',c.destination)}
function kTrong(){const c=actx();if(!c)return;go(130,c.currentTime,.4,.7,'sine',c.destination)}
function kDau(){if(!AT.on)return;const c=actx();if(!c)return;const t=c.currentTime,s=on(.12),f=c.createBiquadFilter(),g=c.createGain();f.type='lowpass';f.frequency.value=500;g.gain.setValueAtTime(.6,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);s.connect(f).connect(g).connect(AT.bus);s.start(t);go(95,t,.16,.6)}
function tatNen(){AT.timers.forEach(clearInterval);AT.timers=[];if(AT.bg){try{AT.bg.stop()}catch(e){}AT.bg=null}if(AT.recEl)AT.recEl.pause()}
function nenTram(i){if(!AT.on)return;tatNen();const c=actx();if(!c)return;AT.tram=i;
 if(i===1){if(AT.rec){AT.recEl=AT.recEl||new Audio(AT.rec.url);AT.recEl.loop=true;AT.recEl.volume=.5;AT.recEl.play().catch(()=>{})}return}
 const s=on(4,1),f=c.createBiquadFilter(),g=c.createGain();f.type='lowpass';f.frequency.value=i===4?260:420;g.gain.value=.05;s.connect(f).connect(g).connect(AT.bus);s.start();AT.bg=s;
 const hot=()=>{const t=c.currentTime,b=2300+Math.random()*1500;rep2(2+Math.floor(Math.random()*4),k=>{const o=c.createOscillator(),v=c.createGain(),q=t+k*.13;o.frequency.setValueAtTime(b,q);o.frequency.exponentialRampToValueAtTime(b*1.35,q+.07);v.gain.setValueAtTime(.0001,q);v.gain.exponentialRampToValueAtTime(.05,q+.02);v.gain.exponentialRampToValueAtTime(.0001,q+.1);o.connect(v).connect(AT.bus);o.start(q);o.stop(q+.12)})};
 if(i===2)AT.timers.push(setInterval(()=>{go(82,c.currentTime,.2,.35);go(70,c.currentTime+.42,.2,.25)},1300));else{hot();AT.timers.push(setInterval(hot,i===4?5200:3100))}}
function nhoNen(v){if(AT.bus)AT.bus.gain.setTargetAtTime(v?.18:1,AT.ctx.currentTime,.2);if(AT.recEl)AT.recEl.volume=v?.12:.5}
/* Thuyết minh thu sẵn, nên máy không có giọng đọc tiếng Việt vẫn nghe được. Tua theo từng câu. */
var TM={i:-1,cau:[],k:0,play:false,auto:false,id:0,tep:''},TMA=null;
function amTM(){if(!TMA){TMA=new Audio;TMA.preload='auto';TMA.ontimeupdate=()=>{if(!TM.play||TM.cho)return;const m=MOCTM[TM.tep];let k=0;while(k<TM.cau.length-1&&TMA.currentTime>=m[k+1]-.04)k++;if(k!==TM.k){TM.k=k;veTM()}};TMA.onended=()=>{if(!TM.play)return;const id=TM.id;TM.k=TM.cau.length;TM.play=false;nhoNen(0);veTM();if(TM.auto&&TM.i<4)setTimeout(()=>{if(id===TM.id){diTram(TM.i+1);tmMo(TM.i+1)}},900)}}return TMA}
function tmMo(i,k){const id=++TM.id,a=amTM(),m=(i+1)+'-'+S.lang;TM.i=i;TM.cau=(L(TRAM[i].nar).match(/[^.?!]+[.?!]+/g)||[]).map(s=>s.trim());TM.k=k||0;TM.play=true;TM.loi=false;TM.cho=true;if(AT.on)nenTram(i);nhoNen(1);if(TM.tep!==m){TM.tep=m;a.src=nguonTM(m)}
 const dat=()=>{if(id===TM.id){a.currentTime=MOCTM[m][TM.k]||0;TM.cho=false}};if(a.readyState>0)dat();else a.addEventListener('loadedmetadata',dat,{once:true});
 a.play().catch(e=>{if(id!==TM.id||e.name==='AbortError')return;TM.play=false;TM.loi=true;TM.tep='';nhoNen(0);veTM()});veTM()}
function tmDung(){TM.id++;TM.play=false;if(TMA)TMA.pause();nhoNen(0);veTM()}
function tatHet(){tmDung();TM.i=-1;TM.auto=false;AT.on=false;tatNen();veTM();veLoa()}

/* Điều hướng: đổi trang ngay trong trình duyệt, địa chỉ vẫn là đường dẫn thật */
var tuyen=p=>{const m=p.match(/^\/(vi|en)\/([a-z0-9-]*)$/);if(!m)return null;const r=m[2]||'trang-chu';return V[r]?[m[1],r]:null};
function veKhung(){document.documentElement.lang=S.lang;document.documentElement.classList.toggle('tinh',GIAM());const k=khungTrang();$('#thu-thanh').innerHTML=k.thu;$('#dau-trang').innerHTML=k.dau;$('#chan-trang').innerHTML=k.chan;$('#nhanh').innerHTML=k.nhanh;document.title=k.ten;goiNgu();veTM()}
function goiNgu(){const g=$('#goi-ngu');g.hidden=!(S.lang==='vi'&&!S.langSet&&!S.enHint&&(navigator.language||'').startsWith('en'));if(!g.hidden)g.innerHTML=`<div class="dai"><span lang="en">Would you like to read this site in English?</span><span class="hang">${btn('ngu','English','chinh')}${btn('boNgu','Giữ tiếng Việt')}</span></div>`}
var chon=e=>e&&e.id?'#'+CSS.escape(e.id):e&&e.dataset?.a?`[data-a="${e.dataset.a}"]`+['i','k','d','s','id'].filter(k=>e.dataset[k]!=null).map(k=>`[data-${k}="${CSS.escape(e.dataset[k])}"]`).join(''):'';
function ve(){const a=document.activeElement,s=$('#noi-dung').contains(a)?chon(a):'';$('#noi-dung').innerHTML=V[R]();if(s){const n=$(s,$('#noi-dung'));if(n)n.focus({preventScroll:true})}sau()}
function sau(){if(R==='toan-canh'){pano();keoPano()}if(R==='buu-thiep'){veBT();keoBT()}taiBanDo();cuon()}
function di(r){if(r!==R)history.pushState({},'',u(r));chuyen(r)}
async function rieng(){if(R==='hop-thu'){S.thu0=null;const j=await goiTB('thu/hop-thu');S.thu0=j?j.ds:[];if(R==='hop-thu')ve();return}if(RIENG.includes(R)&&S.toi===undefined){await taiToi();if(RIENG.includes(R))ve()}}
function chuyen(r,lui){const cu=R;POS[cu]=scrollY;if(r.startsWith('tram-')&&!cu.startsWith('tram-'))T0.tuDau=['trang-chu','ban-do','di-san'].includes(cu)?cu:'ban-do';T0.loi='';dongTam();R=r;veKhung();ve();const b=lui||(cu.startsWith('tram-')&&r===T0.tuDau);scrollTo({top:b&&POS[r]!=null?POS[r]:0,behavior:'instant'});$('#noi-dung h1')?.focus({preventScroll:true});if(AT.on&&r.startsWith('tram-'))nenTram(+r.slice(5)-1);if(r==='dat-tour')goi('cong-khai').then(j=>{Object.assign(S,j);if(R==='dat-tour'&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName))ve()}).catch(()=>{});rieng()}
addEventListener('popstate',()=>{const m=tuyen(location.pathname);if(m&&m[0]===S.lang){if(m[1]!==R)chuyen(m[1],1)}else location.reload()});
/* Bảng nổi: hộp thoại chuẩn, có bẫy tiêu điểm và Esc */
function tam(h,k){const d=$('#tam');$('#tam-trong').innerHTML=h;d.dataset.k=k||'';if(!d.open)d.showModal();d.scrollTop=0;veTM()}
function dongTam(){const d=$('#tam');if(d.open)d.close();$$('.noi-len').forEach(x=>x.classList.remove('noi-len'))}
ACT.dongTam=()=>dongTam();
var tbT;function thongbao(s){const b=$('#thong-bao');b.textContent=s;b.hidden=false;clearTimeout(tbT);tbT=setTimeout(()=>b.hidden=true,5200)}
ACT.menu=()=>tam(`<h2>${_('Menu','Menu')}</h2><nav class="menu-day">${MENU.map(m=>`<a href="${u(m[0])}" data-a="dongTam" ${m[0]===R?'aria-current="page"':''}>${L(m[1])}</a>`).join('')}</nav><div class="hang">${btn('chat',_('Hỏi về Hùng Lô','Ask about Hùng Lô'))}<a class="nut" href="${u('tra-cuu')}" data-a="dongTam">${_('Tra cứu đơn','Find my booking')}</a><a class="nut" href="${u('ma-ho-chieu')}" data-a="dongTam">${_('Tôi đã có hộ chiếu','I have a passport')}</a></div>`);
/* Đổi ngôn ngữ: giữ trang, vị trí, bản nháp và câu thuyết minh đang đọc */
ACT.ngu=()=>{S.lang=S.lang==='vi'?'en':'vi';S.langSet=1;const d=TM.play,i=TM.i,k=TM.k,y=scrollY;tmDung();luu();history.replaceState({},'',u(R));veKhung();ve();scrollTo({top:y,behavior:'instant'});if($('#ht'))laiChat();else if($('#tam').open)dongTam();if(d)tmMo(i,k)};ACT.boNgu=()=>{S.enHint=1;luu();goiNgu()};
ACT.tinhDong=()=>{S.still=S.still?0:1;luu();veKhung();ve()};
/* Cảnh mở cổng */
function moCong(ep){const c=$('#cong');if(!ep){let d;try{d=sessionStorage.getItem('cong')}catch(e){}if(d||R!=='trang-chu'||GIAM())return;}try{sessionStorage.setItem('cong','1')}catch(e){}c.innerHTML=`<div class="canh trai">${canhCong()}</div><div class="canh phai">${canhCong()}</div><button type="button" class="nut" id="bo-qua" data-a="boQua">${_('Bỏ qua','Skip')}</button>`;c.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('mo-ra')));clearTimeout(T0.ct);T0.ct=setTimeout(ACT.boQua,2300)}
ACT.boQua=()=>{const c=$('#cong');c.hidden=true;c.classList.remove('mo-ra');c.innerHTML=''};ACT.xemCong=()=>{scrollTo(0,0);di('trang-chu');if(GIAM())thongbao(_('Chuyển động đang tắt nên cảnh cổng không phát.','Motion is off, so the gate does not play.'));else moCong(1)};
/* Cuộn: mực son nối trạm, các lớp tranh trôi nhẹ */
function cuon(){const b=$('.ban-do');if(b){const m=$('.muc',b);let t=1;if(b.classList.contains('cuon')&&!GIAM()){const r=b.getBoundingClientRect();t=Math.max(.02,Math.min(1,(innerHeight*.8-r.top)/(r.height*.95)));}m.style.strokeDasharray='1 1';m.style.strokeDashoffset=1-t;const moc=[.01,.27,.55,.76,.97];$$('.ghim',b).forEach((g,i)=>g.classList.toggle('den',t>=moc[i]))}
 if(R==='trang-chu'&&!GIAM()&&scrollY<innerHeight)$$('.tranh-lang .lop').forEach(l=>{l.style.transform=`translateY(${scrollY*(.55-l.dataset.d)*.35}px)`})}
var xin=0;addEventListener('scroll',()=>{if(!xin){xin=1;requestAnimationFrame(()=>{xin=0;cuon()})}},{passive:true});
function keo(el,f){let p=null;el.onpointerdown=e=>{p=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)};el.onpointermove=e=>{if(p){f(e.clientX-p[0],e.clientY-p[1]);p=[e.clientX,e.clientY]}};el.onpointerup=el.onpointercancel=()=>{p=null}}
function keoPano(){const e=$('#pano');keo(e,x=>{PN.x-=x/PN.z;pano()});e.onkeydown=k=>{if(k.key==='ArrowLeft'||k.key==='ArrowRight'){k.preventDefault();PN.x+=k.key==='ArrowRight'?90:-90;pano()}}}
function keoBT(){const c=$('#bt');const f=(x,y)=>{if(!BT.img)return;const s=1500/c.clientWidth;BT.x+=x*s;BT.y+=y*s;veBT()};keo(c,f);c.onkeydown=k=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[k.key];if(d&&BT.img){k.preventDefault();f(...d)}}}
/* Sự kiện chung */
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');$$('.menu details[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('a'))d.open=false});if(e.target.id==='tam'){dongTam();return}
 const ln=e.target.closest('a[href^="/"]');if(ln&&!ln.dataset.a?.match(/^ngu$/)&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.button&&!ln.target){const m=tuyen(new URL(ln.href).pathname);if(m&&m[0]===S.lang){e.preventDefault();di(m[1]);return}}if(a&&!a.disabled&&ACT[a.dataset.a]){e.preventDefault();ACT[a.dataset.a](a,e)}});
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.f){e.preventDefault();FORM[f.dataset.f](f,e)}});
document.addEventListener('change',e=>{const c=e.target.dataset?.c;if(c&&SUA[c])SUA[c](e.target)});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(d.dr&&S.draft){S.draft[d.dr]=t.value;luu()}if(d.b==='tu'){T0.tu=t.value;T0.toado='';$('#gmap').href=gmap()}if(d.b==='tim')T0.tim=t.value;if(d.b==='btz'){BT.z=+t.value;veBT()}if(d.b==='btc'){BT.chu=t.value;veBT()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#cong').hidden)ACT.boQua();$$('.menu details[open]').forEach(d=>{d.open=false;$('summary',d).focus()})}if(R==='thu-dau'&&!$('#tam').open&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&!/INPUT|TEXTAREA/.test(e.target.tagName))lat((T0.trang||0)+(e.key==='ArrowRight'?1:-1))});
$('#tam').addEventListener('close',()=>{$$('.noi-len').forEach(x=>x.classList.remove('noi-len'));document.body.classList.remove('in-tep')});

/* Trong lúc chờ tiền về hoặc chờ nhân viên trả lời, hỏi lại máy chủ định kỳ */
setInterval(async()=>{if(document.hidden)return;if(['thanh-toan','tra-cuu'].includes(R)&&S.don&&['hold','unknown','paid','review','refunding'].includes(S.don.st)&&!T0.ban){const cu=S.don.st;try{const j=await goi('toi');if(j.don&&j.don.st!==cu){S.don=j.don;ve()}}catch(e){}}},1e4);
setInterval(()=>{if(!document.hidden&&S.chat?.nv&&$('#tam').open&&$('#ht'))taiChat()},5e3);
{const m=tuyen(location.pathname);S.lang=m?m[0]:S.lang;R=m?m[1]:'trang-chu';AT.rec=S.media.filter(x=>x.k==='xoan').map(x=>({url:x.url,credit:x.credit+' ('+x.lic+')'}))[0]||null;
 document.documentElement.classList.toggle('tinh',GIAM());goiNgu();moCong();sau();if(S.still||R==='thu-dau'||R==='trac-nghiem'||(R==='dat-tour'&&S.draft)){veKhung();ve()}
 // Liên kết riêng trong thư: mã nằm sau dấu # nên không tới nhật ký máy chủ; đổi lấy cookie rồi xóa khỏi thanh địa chỉ
 const t=location.hash.match(/^#t=([\w.-]+)$/);if(t){history.replaceState({},'',location.pathname);goiTB('don/mo',{the:t[1]}).then(rieng).then(()=>ve())}else rieng();
 document.documentElement.dataset.san='1';canhCong()}

var nguonTM=m=>'/am/tram-'+m+'.mp3';
