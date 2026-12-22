// Dữ liệu trình diễn: giá và suất GIẢ LẬP. Chỉ chạy được với cơ sở dữ liệu bản thử.
import {be,dat,nangCap,kiemCheDo} from '../may-chu/db.mjs';import {duLieuThu} from '../may-chu/khoi-tao.mjs';import {C} from '../may-chu/cau-hinh.mjs';
try{if(!C.thu)throw new Error('Lệnh này bị chặn ở bản thật.');await nangCap();await kiemCheDo();if(await duLieuThu())console.log('Đã có giá, giữ nguyên.');await dat('mo_ban',true);console.log('Đã thêm giá và suất giả lập. Các con số này chỉ để thử, không phải giá của ban tổ chức.')}catch(x){console.error('LỖI:',x.message);process.exitCode=1}await be.end();
