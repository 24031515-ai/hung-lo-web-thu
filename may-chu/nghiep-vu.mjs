// NGHIỆP VỤ. Mọi thay đổi về chỗ, tiền, sổ và thưởng đều đi qua đây, trong giao dịch cơ sở dữ liệu.
import {q,gd,lay} from './db.mjs';import {C} from './cau-hinh.mjs';import {loi,rnd,hmac,kyVe,gioiHan} from './bao-mat.mjs';import {taoThu} from './thu.mjs';import {G,voi} from './giao-dien.mjs';
export const nhatKy=(Q,u,viec,dt='',ct='')=>Q('insert into nhat_ky(nguoi_dung_id,viec,doi_tuong,chi_tiet) values($1,$2,$3,$4)',[u?.id??null,viec,dt,ct]);
const ls=(Q,id,viec,u,gc='')=>Q('insert into don_lich_su(don_id,viec,nguoi_dung_id,ghi_chu) values($1,$2,$3,$4)',[id,viec,u?.id??null,gc]);
const GIU=`(trang_thai in('unknown','paid','confirmed') or (trang_thai='hold' and giu_toi>now()))`;
export const quet=(Q=q)=>Q(`with x as(update don set trang_thai='expired' where trang_thai='hold' and giu_toi<=now() returning id) insert into don_lich_su(don_id,viec) select id,'expired' from x`);
const conCho=async(Q,s,tru='')=>s.cho-(await Q(`select coalesce(sum(nguoi_lon+tre_em),0)::int n from don where suat_id=$1 and id<>$2 and ${GIU}`,[s.id,tru]))[0].n;
/* Khách phải đặt trước ngày đi một số ngày, tính theo ngày trên lịch Việt Nam. Chủ trang đổi được trong quản trị; 0 là không bắt buộc */
export const TRUOC=3,datTruoc=(Q=q)=>Q("select gia_tri from he_thong where khoa='dat_truoc'").then(r=>r[0]?+r[0].gia_tri:TRUOC);
/* Ngày nghỉ: nghỉ hằng tuần (1 là thứ Hai, 7 là Chủ nhật; mặc định thứ Hai) và những ngày nghỉ riêng */
export const nghiTuan=()=>lay('nghi_tuan',[1]);
export const NGHI=d=>`(exists(select 1 from ngay_nghi n where n.ngay=${d}) or extract(isodow from ${d})::int in(select x::int from jsonb_array_elements_text(coalesce((select gia_tri from he_thong where khoa='nghi_tuan'),'[1]'::jsonb)) x))`;
export const nghiToi=async()=>(await q("select ngay::text ngay from ngay_nghi where ngay>=(now() at time zone 'Asia/Ho_Chi_Minh')::date order by 1 limit 12")).map(x=>x.ngay);
export const tuoiTE=async()=>{const t=await lay('tuoi_tre_em');return t?.[0]&&t?.[1]?t:G.TUOI0};
const SUAT=`select s.*,s.ngay-(now() at time zone 'Asia/Ho_Chi_Minh')::date<coalesce((select (gia_tri#>>'{}')::int from he_thong where khoa='dat_truoc'),${TRUOC}) tre,(s.ngay+s.gio) at time zone 'Asia/Ho_Chi_Minh' bat_dau,(s.ngay+s.gio) at time zone 'Asia/Ho_Chi_Minh'<=now() qua,${NGHI('s.ngay')} nghi from suat s`;
const khoaSuat=async(Q,id)=>{await Q('select 1 from suat where id=$1 for update',[id]);return (await Q(SUAT+' where s.id=$1',[id]))[0]};
/* Luôn khóa suất trước, đơn sau, để hai thao tác cùng lúc không chờ nhau vòng tròn */
async function khoaDon(Q,id){const a=(await Q('select suat_id from don where id=$1',[id]))[0];if(!a)loi(404,'Không tìm thấy đơn.','Booking not found.');const s=await khoaSuat(Q,a.suat_id);return {s,o:(await Q('select * from don where id=$1 for update',[id]))[0]}}
const doi=async(Q,o,st,u,gc)=>{await Q('update don set trang_thai=$2 where id=$1',[o.id,st]);o.trang_thai=st;await ls(Q,o.id,st,u,gc)};
export const giaNay=async(Q=q)=>(await Q('select * from gia order by id desc limit 1'))[0]||null;
export const dangGia=g=>g?{adult:g.nguoi_lon,child:g.tre_em,gMin:g.doan_tu,gPct:g.doan_giam}:{adult:null,child:null,gMin:null,gPct:null};
export const dsSuat=async()=>(await q(SUAT+` where s.ngay>=(now() at time zone 'Asia/Ho_Chi_Minh')::date order by s.ngay,s.gio limit 200`)).map(s=>s);
export async function suatCongKhai(){const [ds,g]=await Promise.all([dsSuat(),q(`select suat_id,sum(nguoi_lon+tre_em)::int n from don where ${GIU} group by 1`)]),m=new Map(g.map(x=>[x.suat_id,x.n]));return ds.map(s=>{const con=Math.max(0,s.cho-(m.get(s.id)||0));return {id:String(s.id),date:s.ngay,time:s.gio,con,tt:s.qua?'past':s.tam_dung?'off':s.nghi?'nghi':s.tre?'late':con<1?'full':'open'}})}

/* Điều kiện mở bán. Bản thử chỉ cần giá và suất. */
export async function dieuKien(){const [g,lh,mt,dk,age,luu]=await Promise.all([giaNay(),lay('lien_he',G.LIENHE0),lay('diem_hen',G.HEN0),lay('dieu_khoan_duyet'),tuoiTE(),lay('luu_ngay')]);const s=(await suatCongKhai()).some(x=>x.tt==='open');
 const d=[['Giá người lớn và trẻ em',!!g,1],['Ít nhất một suất còn nhận khách',s,1],['Quy định tuổi trẻ em, đủ tiếng Việt và tiếng Anh',!!(age[0]&&age[1])],['Điểm hẹn đã duyệt, đủ tiếng Việt và tiếng Anh',!!(mt[0]&&mt[1])],['Hotline, Zalo hoặc email liên hệ',!!(lh.hotline||lh.zalo||lh.email)],['Chính sách bán hàng được chủ dự án duyệt',!!dk],['Thời hạn lưu dữ liệu khách',!!luu],['Tài khoản nhận tiền trong cấu hình',C.tt!=='mo-phong'],['Máy chủ gửi thư trong cấu hình',!!C.smtp.may],['Website chạy bằng HTTPS',C.https]];
 return d.filter(x=>!C.thu||x[2]).map(([t,ok])=>({t,ok}))}
export async function dangBan(){if(!await lay('mo_ban',false))return false;return !!await giaNay()}

export async function thuongHop(Q,ma){const t=(await Q('select * from thuong where ma=$1',[String(ma).trim().toUpperCase()]))[0];if(!t||t.het_han<new Date())loi(400,'Mã ưu đãi không đúng hoặc đã hết hạn.','This code is wrong or has expired.');if((await Q("select 1 from don where thuong_id=$1 and trang_thai not in('expired','refunded')",[t.id])).length)loi(400,'Mã này đã được dùng cho một đơn khác.','This code is already used by another booking.');return t}
export async function datCho(d,ip){
 const s0=(v,n)=>String(v??'').trim().slice(0,n),a=+d.adult,c=+d.child,ten=s0(d.name,120),dt=s0(d.phone,40),mail=s0(d.email,200).toLowerCase(),lang=d.lang==='en'?'en':'vi';
 if(!/^[\w-]{10,64}$/.test(d.key||''))loi(400,'Yêu cầu không hợp lệ.','Invalid request.');
 if(!Number.isInteger(a)||!Number.isInteger(c)||a<0||c<0||a+c<1||a+c>1000)loi(400,'Số khách chưa đúng.','The number of guests is not valid.');
 if(c>0&&a<1)loi(400,'Vé trẻ em chỉ bán kèm vé người lớn. Bạn chọn thêm ít nhất 1 người lớn nhé.','Child tickets are sold only with an adult ticket. Please add at least 1 adult.');
 if(ten.length<2)loi(400,'Nhập họ tên người liên hệ.','Enter the contact person’s name.');if(dt.replace(/\D/g,'').length<8)loi(400,'Số điện thoại chưa đủ chữ số.','The phone number is too short.');if(!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(mail))loi(400,'Email chưa đúng dạng, ví dụ ten@example.com.','The email looks wrong. Example: name@example.com.');
 if(d.agree!==true)loi(400,'Bạn cần tích ô đồng ý chính sách.','Please tick the policy box.');
 const cu=(await q('select * from don where khoa_lap=$1',[d.key]))[0];if(cu)return cu;
 if(!await dangBan())loi(409,'Tour chưa mở bán.','The tour is not on sale.');gioiHan('dat:'+ip,20,600);
 const giu=await lay('giu_phut',C.tt==='mo-phong'?10:30);
 const cs=(await q("select xuat_ban v from bai where khoa='policy'"))[0]?.v;
 return gd(async Q=>{await quet(Q);const s=await khoaSuat(Q,Number.isInteger(+d.slot)?+d.slot:0);
  const lap=(await Q('select * from don where khoa_lap=$1',[d.key]))[0];if(lap)return lap; // bấm hai lần: trả về đúng đơn cũ
  if(s?.nghi&&!s.qua)loi(409,'Ngày này làng nghỉ. Bạn chọn ngày khác nhé.','The village is closed on this day. Please choose another date.');
  if(!s||s.qua||s.tam_dung)loi(409,'Khung giờ này không còn nhận khách. Bạn chọn giờ khác nhé.','This time is no longer available. Please choose another.');
  if(s.tre){const n=await datTruoc(Q),tu=Date.now()+n*864e5;loi(409,`Tour này cần đặt trước ngày đi ít nhất ${n} ngày. Bạn chọn ngày từ ${G.isoVN(tu).split('-').reverse().join('/')} trở đi nhé.`,`This tour must be booked at least ${n} day${n>1?'s':''} ahead. Please choose a date from ${G.isoVN(tu).split('-').reverse().join('/')} onwards.`)}
  const con=await conCho(Q,s);if(a+c>con)loi(409,`Chỉ còn ${con} chỗ. Đơn của bạn cần ${a+c} chỗ.`,`Only ${con} places left. Your booking needs ${a+c}.`);
  if((await Q("select count(*)::int n from don where email=$1 and trang_thai='hold'",[mail]))[0].n>=3)loi(429,'Email này đang giữ chỗ ở 3 đơn chưa trả tiền. Hãy hoàn tất hoặc chờ hết hạn giữ chỗ.','This email already has 3 unpaid bookings. Please complete one or wait for the holds to expire.');
  const t=d.coupon?await thuongHop(Q,d.coupon):null,g=G.tinhGia(dangGia(await giaNay(Q)),{adult:a,child:c,group:!!d.group,pct:t?.giam});
  if(d.total!=null&&+d.total!==g.total)loi(409,`Giá vừa được cập nhật. Tổng mới là ${G.vnd(g.total)}. Bạn xem lại trước khi tiếp tục.`,`The price has just changed. The new total is ${G.vnd(g.total)}. Please review before continuing.`);
  const id='HL'+G.isoVN(Date.now()).slice(2).replace(/-/g,'')+rnd(4),dk=voi(lang,x=>x.L(cs||x.CHINHSACH0));
  const o=(await Q(`insert into don(id,khoa_lap,suat_id,nguoi_lon,tre_em,doan,gia,tong,dieu_khoan,dong_y_luc,ngon_ngu,ten,dien_thoai,email,ghi_chu,trang_thai,giu_toi,thuong_id) values($1,$2,$3,$4,$5,$6,$7,$8,$9,now(),$10,$11,$12,$13,$14,'hold',now()+make_interval(mins=>$15),$16) returning *`,[id,d.key,s.id,a,c,!!d.group,g,g.total,dk,lang,ten,dt,mail,s0(d.note,1000),giu,t?.id??null]))[0];
  await ls(Q,id,'hold');if(g.total===0){await doi(Q,o,'paid');await taoThu(Q,await donDay(o,Q),'paid')}return o})}

/* ===== TIỀN ===== */
const daNhan=async(Q,id)=>(await Q("select coalesce(sum(so_tien),0)::bigint n from thanh_toan where don_id=$1 and ket_qua='ok'",[id]))[0].n;
const daHoan=async(Q,id)=>(await Q("select coalesce(sum(so_tien),0)::bigint n from hoan_tien where don_id=$1 and trang_thai='xong'",[id]))[0].n;
async function apTien(Q,id,u){const {s,o}=await khoaDon(Q,id),n=await daNhan(Q,id),kh=o.nguoi_lon+o.tre_em;
 if(!['hold','unknown','expired','review'].includes(o.trang_thai)){await ls(Q,id,'nhan_them',u,'Có thêm khoản tiền về');return o.trang_thai}
 let st='paid',gc='';if(n!==o.tong){st='review';gc=`Nhận ${G.vnd(n)}, cần ${G.vnd(o.tong)}`}
 else if(['expired','review'].includes(o.trang_thai)||(o.trang_thai==='hold'&&o.giu_toi<=new Date())){if(!s||s.qua||s.tam_dung||s.nghi||await conCho(Q,s,id)<kh){st='review';gc='Tiền về muộn, không còn chỗ'}
  else if(s.tre&&o.trang_thai!=='review'){st='review';gc='Tiền về sau khi hết giữ chỗ và đã quá hạn đặt trước'}
  else if(o.thuong_id&&(await Q("select 1 from don where thuong_id=$1 and id<>$2 and trang_thai not in('expired','refunded')",[o.thuong_id,id])).length){st='review';gc='Mã ưu đãi đã dùng cho đơn khác'}}
 if(o.trang_thai===st){await ls(Q,id,st,u,gc);return st}
 await doi(Q,o,st,u,gc);await taoThu(Q,await donDay(o,Q,n),st);return st}
/* Ghi một khoản tiền. Cùng mã giao dịch và số tiền thì bỏ qua, dù đến bao nhiêu lần. */
export const ghiTien=({kenh,ma,ngoai=null,tien,noiDung='',donId=null},u)=>gd(async Q=>{
 const o=donId?(await Q('select id from don where id=$1',[donId]))[0]:null;if(donId&&!o&&u)loi(404,'Không tìm thấy đơn.');if(o)await khoaDon(Q,o.id);
 const r=await Q("insert into thanh_toan(don_id,kenh,ma_giao_dich,ma_ngoai,so_tien,ket_qua,noi_dung,nguoi_dung_id) values($1,$2,$3,$4,$5,'ok',$6,$7) on conflict do nothing returning id",[o?.id??null,kenh,ma,ngoai,tien,noiDung.slice(0,300),u?.id??null]);
 if(!r.length){await nhatKy(Q,u,'Thông báo tiền lặp, bỏ qua',o?.id||'','GD …'+ma.slice(-4));return 'lap'}
 await nhatKy(Q,u,'Ghi nhận tiền về',o?.id||'(chưa khớp đơn)',G.vnd(tien)+' · '+kenh);return o?apTien(Q,o.id,u):'chua_khop'});
export const ganTien=(ttId,donId,u)=>gd(async Q=>{await khoaDon(Q,donId);const r=await Q('update thanh_toan set don_id=$2 where id=$1 and don_id is null returning id',[ttId,donId]);if(!r.length)loi(409,'Khoản này đã được gán.');await nhatKy(Q,u,'Gán khoản tiền vào đơn',donId);return apTien(Q,donId,u)});
export const thatBai=id=>gd(async Q=>{const {o}=await khoaDon(Q,id);if(!['hold','unknown'].includes(o.trang_thai))return o.trang_thai;await Q("insert into thanh_toan(don_id,kenh,ma_giao_dich,so_tien,ket_qua) values($1,$2,$3,0,'fail')",[id,C.tt,rnd(12)]);if(o.trang_thai==='unknown')await doi(Q,o,o.giu_toi>new Date()?'hold':'expired');else await ls(Q,id,'fail');return o.trang_thai});
/* Khách báo đã chuyển, hoặc kết nối bị ngắt: giữ chỗ và chờ đối soát. KHÔNG coi là đã trả tiền. */
export const choDoiSoat=id=>gd(async Q=>{await quet(Q);const {o}=await khoaDon(Q,id);if(o.trang_thai==='hold')await doi(Q,o,'unknown',null,'Khách báo đã chuyển khoản');else if(o.trang_thai==='expired')await ls(Q,id,'khach_bao',null,'Khách báo đã chuyển sau khi hết giữ chỗ');return o.trang_thai});
export const chuaNhan=(id,u)=>gd(async Q=>{const {o}=await khoaDon(Q,id);if(o.trang_thai!=='unknown')return;await doi(Q,o,o.giu_toi>new Date()?'hold':'expired',u,'Đối soát: chưa thấy tiền');await nhatKy(Q,u,'Đối soát: chưa nhận tiền',id)});
export const nhanDonXet=(id,ly,u)=>gd(async Q=>{if(!ly?.trim())loi(400,'Cần ghi lý do.');const {s,o}=await khoaDon(Q,id);if(o.trang_thai!=='review')loi(409,'Đơn không ở trạng thái cần đối soát.');if(s.qua||await conCho(Q,s,id)<o.nguoi_lon+o.tre_em)loi(409,'Khung giờ này không đủ chỗ. Hãy thêm chỗ hoặc hoàn tiền.');await doi(Q,o,'paid',u,ly);await nhatKy(Q,u,'Nhận đơn sau đối soát',id,ly)});
export const xacNhan=(id,u)=>gd(async Q=>{const {o}=await khoaDon(Q,id);if(o.trang_thai==='confirmed')return;if(o.trang_thai!=='paid')loi(409,'Đơn chưa ở trạng thái chờ duyệt.');await doi(Q,o,'confirmed',u);for(let i=0;i<o.nguoi_lon+o.tre_em;i++)await Q('insert into du_khach(don_id,thu_tu,ten,tre_em) values($1,$2,$3,$4) on conflict do nothing',[id,i+1,i?'':o.ten,i>=o.nguoi_lon]);await taoThu(Q,await donDay(o,Q),'confirmed');await nhatKy(Q,u,'Duyệt đơn',id)});
export const khongPhucVu=(id,ly,u)=>gd(async Q=>{if(!ly?.trim())loi(400,'Cần ghi lý do.');const {o}=await khoaDon(Q,id);if(!['paid','confirmed','review'].includes(o.trang_thai))loi(409,'Đơn này không có khoản đã thu.');
 if((await Q("select 1 from hoan_tien where don_id=$1 and trang_thai<>'xong'",[id])).length)loi(409,'Đơn đang có một yêu cầu hoàn tiền chưa xong.');const n=await daNhan(Q,id)-await daHoan(Q,id);
 if(n<=0){await doi(Q,o,'refunded',u,ly)}else{await Q("insert into hoan_tien(don_id,loai,so_tien,ly_do,nguoi_dung_id) values($1,'toan_bo',$2,$3,$4)",[id,n,ly.trim(),u.id]);await doi(Q,o,'refunding',u,ly);await taoThu(Q,await donDay(o,Q),'refunding')}await nhatKy(Q,u,'Không thể phục vụ, lập yêu cầu hoàn tiền',id,ly)});
export const hoanThua=(id,u)=>gd(async Q=>{const {o}=await khoaDon(Q,id);if(!['paid','confirmed'].includes(o.trang_thai))loi(409,'Đơn không ở trạng thái phù hợp.');const n=await daNhan(Q,id)-await daHoan(Q,id)-o.tong;if(n<=0)loi(409,'Đơn không thừa tiền.');await Q("insert into hoan_tien(don_id,loai,so_tien,ly_do,nguoi_dung_id) values($1,'thua',$2,'Khách chuyển thừa',$3)",[id,n,u.id]).catch(x=>{if(x.code==='23505')loi(409,'Đơn đang có một yêu cầu hoàn tiền chưa xong.');throw x});await nhatKy(Q,u,'Lập yêu cầu hoàn tiền thừa',id,G.vnd(n))});
export const ketQuaHoan=(hid,ok,ma,u)=>gd(async Q=>{const h0=(await Q('select don_id from hoan_tien where id=$1',[hid]))[0];if(!h0)loi(404,'Không tìm thấy yêu cầu.');const {o}=await khoaDon(Q,h0.don_id),h=(await Q('select * from hoan_tien where id=$1 for update',[hid]))[0];if(h.trang_thai==='xong')return 'lap';
 if(!ok){await Q("update hoan_tien set trang_thai='loi' where id=$1",[hid]);await ls(Q,o.id,'hoan_loi',u);await nhatKy(Q,u,'Hoàn tiền lỗi, yêu cầu vẫn mở',o.id);return 'loi'}
 if(!ma?.trim())loi(400,'Nhập mã giao dịch hoàn tiền trên ứng dụng ngân hàng.');await Q("update hoan_tien set trang_thai='xong',ma_giao_dich=$2,xong_luc=now() where id=$1",[hid,ma.trim().slice(0,80)]);if(h.loai==='toan_bo'){await doi(Q,o,'refunded',u);await taoThu(Q,await donDay(o,Q),'refunded')}else await ls(Q,o.id,'hoan_thua_xong',u);await nhatKy(Q,u,'Đã hoàn tiền',o.id,G.vnd(h.so_tien));return 'xong'});

/* ===== HỘ CHIẾU ===== */
export const chuanMa=m=>String(m||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^HL/,'');
const bamMa=m=>hmac('hochieu|'+chuanMa(m));const maMoi=()=>'HL-'+rnd(4)+'-'+rnd(4)+'-'+rnd(4);
export const capSo=(dkId,ten,u)=>gd(async Q=>{ten=String(ten||'').trim().slice(0,120);if(!ten)loi(400,'Nhập tên in trên sổ.');const v=(await Q('select k.*,d.trang_thai from du_khach k join don d on d.id=k.don_id where k.id=$1 for update of k',[dkId]))[0];if(!v)loi(404,'Không tìm thấy du khách.');if(v.trang_thai!=='confirmed')loi(409,'Chỉ cấp sổ cho đơn đã xác nhận.');
 const ma=maMoi(),r=await Q('insert into ho_chieu(du_khach_id,ma_bam,ma_cuoi,cap_boi) values($1,$2,$3,$4) on conflict(du_khach_id) do nothing returning id',[dkId,bamMa(ma),ma.slice(-2),u.id]);if(!r.length)loi(409,'Khách này đã có sổ. Nếu mất mã, dùng “Cấp lại mã”.');await Q('update du_khach set ten=$2 where id=$1',[dkId,ten]);await nhatKy(Q,u,'Cấp sổ',v.don_id,'…'+ma.slice(-2));return ma});
export const capLai=(id,ly,u)=>gd(async Q=>{if(!ly?.trim())loi(400,'Ghi lý do và cách đã đối chiếu người giữ sổ.');const ma=maMoi(),r=await Q('update ho_chieu set ma_bam=$2,ma_cuoi=$3,phien_ban=phien_ban+1 where id=$1 returning id',[id,bamMa(ma),ma.slice(-2)]);if(!r.length)loi(404,'Không tìm thấy sổ.');await nhatKy(Q,u,'Cấp lại mã sổ','…'+ma.slice(-2),ly);return ma});
const HC=`select h.*,k.ten,k.don_id,k.tre_em,d.trang_thai don_tt,d.email,d.ngon_ngu,array(select tram_id from tien_trinh t where t.ho_chieu_id=h.id) tram,t.ma thuong_ma,t.giam,t.het_han from ho_chieu h join du_khach k on k.id=h.du_khach_id join don d on d.id=k.don_id left join thuong t on t.ho_chieu_id=h.id`;
export const timMa=async ma=>(await q(HC+" where h.ma_bam=$1 and d.trang_thai='confirmed'",[bamMa(ma)]))[0]||null;
export const layHC=async(id,pb,Q=q)=>(await Q(HC+" where h.id=$1 and h.phien_ban=$2 and d.trang_thai='confirmed'",[id,pb]))[0]||null;
export const dsHC=async(tim)=>{const m=chuanMa(tim);return q(HC+` where $1='' or h.ma_bam=$2 or h.ma_cuoi=$3 or k.don_id=$4 or k.ten ilike $5 order by (h.xong_luc is null) desc,h.id desc limit 100`,[tim,bamMa(tim),m.length===2?m:'--',tim.toUpperCase(),'%'+tim.replace(/[%_\\]/g,'\\$&')+'%'])};
export const tuGhi=(id,tram)=>gd(async Q=>{const h=(await Q('select xong_luc from ho_chieu where id=$1 for update',[id]))[0];if(!h||h.xong_luc||!(tram>=1&&tram<=5))return;const r=await Q('delete from tien_trinh where ho_chieu_id=$1 and tram_id=$2 returning 1',[id,tram]);if(!r.length)await Q('insert into tien_trinh(ho_chieu_id,tram_id) values($1,$2)',[id,tram])});
export const duyetDau=(id,{dau,khop,ly},u)=>gd(async Q=>{const h=(await Q('select h.*,d.trang_thai dt from ho_chieu h join du_khach k on k.id=h.du_khach_id join don d on d.id=k.don_id where h.id=$1 for update of h',[id]))[0];if(!h)loi(404,'Không tìm thấy sổ.');if(h.xong_luc){await nhatKy(Q,u,'Duyệt lại sổ, bỏ qua, không cấp thêm','…'+h.ma_cuoi);return 'lap'}if(h.dt!=='confirmed')loi(409,'Đơn của sổ này không còn hiệu lực.');
 if(!Array.isArray(dau)||new Set(dau.map(Number).filter(x=>x>=1&&x<=5)).size<5||khop!==true)loi(400,'Cần kiểm tra đủ 5 dấu giấy và đối chiếu tên, mã.');ly=String(ly||'').trim();const n=(await Q('select count(*)::int n from tien_trinh where ho_chieu_id=$1',[id]))[0].n;if(n<5&&!ly)loi(400,'Khách chưa tự ghi đủ 5 trạm. Hãy ghi lý do đối chiếu.');
 await Q('update ho_chieu set xong_luc=now(),xong_boi=$2,ly_do=$3 where id=$1',[id,u.id,ly]);const c=await lay('uu_dai',{},Q);if(c.pct&&c.days)await Q("insert into thuong(ho_chieu_id,ma,giam,het_han) values($1,$2,$3,now()+make_interval(days=>$4)) on conflict do nothing",[id,(C.thu?'THU-':'XOAN-')+rnd(8),c.pct,c.days]);await nhatKy(Q,u,'Duyệt đủ 5 dấu','…'+h.ma_cuoi,ly);return 'ok'});
export const traoQua=(id,u)=>gd(async Q=>{const r=await Q('update ho_chieu set qua_luc=now(),qua_boi=$2 where id=$1 and xong_luc is not null and qua_luc is null returning ma_cuoi',[id,u.id]);if(!r.length)return 'lap';await nhatKy(Q,u,'Trao quà','…'+r[0].ma_cuoi);return 'ok'});

/* ===== DẠNG DỮ LIỆU GỬI RA NGOÀI ===== */
export async function donDay(o,Q=q,nhan){const s=(await Q('select ngay,gio from suat where id=$1',[o.suat_id]))[0],h=(await Q('select * from hoan_tien where don_id=$1 order by id desc limit 1',[o.id]))[0];return {id:o.id,st:o.trang_thai,date:s.ngay,time:s.gio,adult:o.nguoi_lon,child:o.tre_em,price:o.gia,terms:o.dieu_khoan,lang:o.ngon_ngu,name:o.ten,phone:o.dien_thoai,email:o.email,note:o.ghi_chu,holdTo:+o.giu_toi,t:+o.tao_luc,nhan,refund:h&&h.loai==='toan_bo'?{amt:h.so_tien,why:h.ly_do,done:h.xong_luc?+h.xong_luc:0}:null}}
export const veDon=id=>kyVe('don',id);
/* Xóa thông tin cá nhân của đơn đã quá thời hạn lưu; giữ số tiền và trạng thái cho sổ sách */
export async function donDep(){await quet();await q('delete from phien where het_han<now()');await q('delete from otp where het_han<now()');await q("update thu set noi_dung='(đã xóa mã xác thực)' where loai='otp' and tao_luc<now()-interval '1 hour' and noi_dung<>'(đã xóa mã xác thực)'");
 const n=await lay('luu_ngay');if(!n)return 0;return gd(async Q=>{const r=await Q("update don d set ten='(đã xóa)',dien_thoai='',email='da-xoa@invalid',ghi_chu='',an_danh_luc=now() from suat s where s.id=d.suat_id and d.an_danh_luc is null and s.ngay<(now()-make_interval(days=>$1))::date and d.tao_luc<now()-make_interval(days=>$1) and d.trang_thai in('confirmed','expired','refunded') returning d.id",[n]),ids=r.map(x=>x.id);
  await Q("update du_khach set ten='(đã xóa)' where don_id=any($1)",[ids]);await Q("update danh_gia set ten='' where ho_chieu_id in(select h.id from ho_chieu h join du_khach k on k.id=h.du_khach_id where k.don_id=any($1))",[ids]);await Q('delete from thu where don_id=any($1)',[ids]);await Q('delete from hoi_thoai where sua_luc<now()-make_interval(days=>$1)',[n]);await Q('delete from nhat_ky where luc<now()-make_interval(days=>greatest($1,365))',[n]);if(ids.length)await nhatKy(Q,null,'Xóa dữ liệu cá nhân quá hạn','',ids.length+' đơn');return ids.length})}
