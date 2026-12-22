// Tạo hoặc nâng cấp cơ sở dữ liệu. Chạy nhiều lần không sao.
import {be,nangCap,kiemCheDo} from '../may-chu/db.mjs';import {C} from '../may-chu/cau-hinh.mjs';
try{const m=await nangCap();await kiemCheDo();console.log(m.length?'Đã chạy: '+m.join(', '):'Cơ sở dữ liệu đã mới nhất.');console.log('Chế độ:',C.cheDo)}catch(x){console.error('LỖI:',x.message);process.exitCode=1}await be.end();
