// Việc làm một lần khi khởi động, dành cho nơi thuê không cho gõ lệnh (ví dụ Render).
import {q,lay,dat} from './db.mjs';import {C} from './cau-hinh.mjs';import {hmac,bamMK,matKhauYeu} from './bao-mat.mjs';import {NGHI} from './nghiep-vu.mjs';
/* Quản trị viên lấy từ QT_EMAIL và QT_MAT_KHAU do chủ trang tự điền. Đã làm rồi thì bỏ qua, nên đổi mật khẩu trong trang quản trị vẫn giữ. Sửa QT_MAT_KHAU rồi khởi động lại là cách lấy lại khi quên. */
export async function quanTriTuCauHinh(){const {email,mk}=C.qt;if(!email||!mk)return;const dau=hmac('qt|'+email+'|'+mk);if(await lay('qt_cau_hinh')===dau)return;
 const y=!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?'QT_EMAIL chưa đúng.':matKhauYeu(mk);if(y){console.error('CHƯA TẠO ĐƯỢC QUẢN TRỊ VIÊN:',y,'Sửa QT_EMAIL hoặc QT_MAT_KHAU rồi khởi động lại.');return}
 const r=(await q("insert into nguoi_dung(ten,email,mat_khau,vai) values('Quản trị Hùng Lô',$1,$2,'quan_tri') on conflict(email) do update set mat_khau=$2,vai='quan_tri',hoat_dong=true,phai_doi=false returning id",[email,await bamMK(mk)]))[0];
 await q('delete from phien where nguoi_dung_id=$1',[r.id]);await dat('qt_cau_hinh',dau);await q("insert into nhat_ky(viec,doi_tuong) values('Tạo hoặc đặt lại quản trị viên từ cấu hình máy chủ',$1)",[email]);console.log('Đã tạo quản trị viên từ cấu hình.')}
/* Giá và suất GIẢ LẬP để có cái mà thử. Chỉ dùng cho bản thử. Không ghi đè điều chủ trang đã nhập. */
export async function duLieuThu(){if(!C.thu)throw new Error('Lệnh này bị chặn ở bản thật.');const coGia=(await q('select 1 from gia limit 1')).length>0;if(!coGia)await q('insert into gia(nguoi_lon,tre_em) values(100000,50000)');
 const tr=await lay('dat_truoc',3);for(const [n,g] of [[tr+1,'08:00'],[tr+1,'14:00'],[tr+2,'08:00'],[tr+4,'08:00'],[tr+6,'14:00']])await q(`insert into suat(ngay,gio,cho) select d,$2,12 from (select (now() at time zone 'Asia/Ho_Chi_Minh')::date+$1::int d) x where not ${NGHI('d')} on conflict do nothing`,[n,g]);
 if(await lay('mo_ban')===null)await dat('mo_ban',true);return coGia}
/* Bản thử để lâu ngày sẽ hết suất. Hết thì tự thêm suất giả lập, để khách vào lúc nào cũng thử được. */
export async function giuBanThu(){if(!C.thu||!C.tuThem)return;if(!(await q(`select 1 from suat where ngay>(now() at time zone 'Asia/Ho_Chi_Minh')::date and ngay>=(now() at time zone 'Asia/Ho_Chi_Minh')::date+$1::int and not ${NGHI('ngay')} limit 1`,[await lay('dat_truoc',3)])).length)await duLieuThu()}
