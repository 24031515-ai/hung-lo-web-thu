// Đọc cấu hình từ .env và biến môi trường. Thiếu mục bắt buộc thì dừng ngay, không đoán.
import fs from 'node:fs';import path from 'node:path';
export const GOC=path.join(import.meta.dirname,'..');
if(!process.env.KHONG_DOC_ENV&&fs.existsSync(path.join(GOC,'.env')))process.loadEnvFile(path.join(GOC,'.env'));
const e=process.env,dung=s=>{console.error('CẤU HÌNH SAI: '+s);process.exit(1)};
export const C={cheDo:e.CHE_DO||'thu',db:e.DATABASE_URL,khoa:e.KHOA_BI_MAT||'',diaChi:(e.DIA_CHI||e.RENDER_EXTERNAL_URL||'http://localhost:3000').replace(/\/+$/,''),cong:+(e.PORT||3000),proxy:e.SAU_PROXY||'',kho:path.resolve(GOC,e.THU_MUC_KHO||'./kho'),
 tt:e.THANH_TOAN||'mo-phong',tk:{ten:e.TK_TEN||'',so:(e.TK_SO||'').replace(/\s/g,''),nh:e.TK_NGAN_HANG||'',bin:e.TK_BIN||'',anh:/^\/anh\/[\w-]+\.(jpg|png|webp)$/.test(e.TK_ANH||'')?e.TK_ANH:''},sepay:e.SEPAY_KHOA||'',
 qt:{email:(e.QT_EMAIL||'').trim().toLowerCase(),mk:(e.QT_MAT_KHAU||'').trim()},tuThem:e.TU_THEM_DU_LIEU_THU==='1',giuThuc:Math.max(0,+e.GIU_THUC||0),tepCSDL:e.TEP_TRONG_CSDL==='1',hanCSDL:Math.max(0,+e.HAN_CSDL_NGAY||0),
 smtp:{may:e.SMTP_MAY||'',cong:+(e.SMTP_CONG||587),ten:e.SMTP_TEN||'',mk:e.SMTP_MAT_KHAU||''},thuTu:e.THU_TU||'',
 thoiTiet:{loai:e.THOI_TIET||'tat',vi:e.VI_DO||'',kinh:e.KINH_DO||'',khoa:e.THOI_TIET_KHOA||''}};
C.thu=C.cheDo==='thu';C.https=C.diaChi.startsWith('https://');
if(!['thu','that'].includes(C.cheDo))dung('CHE_DO chỉ nhận "thu" hoặc "that".');
if(!C.db)dung('chưa có DATABASE_URL.');
if(C.khoa.length<32)dung('KHOA_BI_MAT cần từ 32 ký tự. Xem cách tạo trong .env.example.');
if(!['mo-phong','chuyen-khoan','sepay'].includes(C.tt))dung('THANH_TOAN không hợp lệ.');
if(!C.thu&&C.tt==='mo-phong')dung('Bản thật không được dùng THANH_TOAN=mo-phong.');
if(C.tt!=='mo-phong'&&!(C.tk.ten&&/^\d{6,19}$/.test(C.tk.so)&&/^\d{6}$/.test(C.tk.bin)&&C.tk.nh))dung('Chuyển khoản cần đủ TK_TEN, TK_SO, TK_NGAN_HANG, TK_BIN.');
if(C.tt==='sepay'&&C.sepay.length<16)dung('THANH_TOAN=sepay cần SEPAY_KHOA.');
if(!C.thu&&!C.https&&!/^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(C.diaChi))dung('Bản thật cần DIA_CHI bắt đầu bằng https://.');
if(C.smtp.may&&!C.thuTu)dung('Có SMTP_MAY thì cần THU_TU.');
