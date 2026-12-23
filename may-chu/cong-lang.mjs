// CỔNG LÀNG: mở link là thấy cổng, bấm vào thì cổng mở rồi mới thấy web. Dùng chung cho trang chủ và trang quản trị
import crypto from 'node:crypto';import {G} from './giao-dien.mjs';
/* Chạy ngay khi trình duyệt đọc tới, trước khi vẽ trang, nên khách không thoáng thấy web rồi mới thấy cổng.
   Đi lại trong web, đổi tiếng hoặc bấm nút quay lại thì không phải mở cổng lần nữa. Trình duyệt tắt JavaScript thì cổng không hiện, web vẫn đọc được. */
const LENH=`(()=>{const c=document.getElementById('cong'),h=document.documentElement,qt=/^\\/admin/,p=location.pathname;let v=null,g=0;try{v=new URL(document.referrer)}catch(e){}
window.hienCong=()=>{clearTimeout(g);c.classList.remove('mo-ra');c.hidden=false;h.classList.add('dong')};
const mo=()=>{if(c.hidden||c.classList.contains('mo-ra'))return;h.classList.remove('dong');c.classList.add('mo-ra');g=setTimeout(()=>{c.hidden=true;c.classList.remove('mo-ra')},(parseFloat(getComputedStyle(c.querySelector('.canh')).transitionDuration)||0)*1000)};
c.addEventListener('click',mo);c.addEventListener('wheel',e=>e.preventDefault(),{passive:false});c.addEventListener('touchmove',e=>{if(e.touches.length<2)e.preventDefault()},{passive:false});
document.addEventListener('keydown',e=>{if(!c.hidden&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();mo()}});
const trong=v&&v.origin===location.origin&&qt.test(v.pathname)===qt.test(p),lui=(performance.getEntriesByType('navigation')[0]||{}).type==='back_forward';
if((qt.test(p)||/^\\/(vi|en)\\/$/.test(p))&&!trong&&!lui)hienCong()})()`;
export const BAM=`'sha256-${crypto.createHash('sha256').update(LENH).digest('base64')}'`;
const dung=(l,qt)=>`<div id="cong" role="dialog" aria-modal="true" aria-labelledby="cong-ten" hidden>${G.congLang(l,qt)}</div><script>${LENH}</script>`;
export const CONG={vi:dung('vi'),en:dung('en'),qt:dung('vi',true)};
