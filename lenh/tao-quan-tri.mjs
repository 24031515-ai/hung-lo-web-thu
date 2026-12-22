// Tạo quản trị viên đầu tiên, hoặc đặt lại mật khẩu khi quên. Mật khẩu gõ vào chỉ hiện dấu sao.
import readline from 'node:readline';import {be,q,nangCap,kiemCheDo} from '../may-chu/db.mjs';import {bamMK,matKhauYeu} from '../may-chu/bao-mat.mjs';import {C} from '../may-chu/cau-hinh.mjs';
// Lúc gõ mật khẩu chỉ hiện dấu sao, để biết đã gõ mấy ký tự. Bộ gõ tiếng Việt hay tự đổi chữ, nên nhắc tắt trước.
const TTY=!!process.stdin.isTTY,rl=readline.createInterface({input:process.stdin,output:process.stdout,terminal:TTY}),dong=rl[Symbol.asyncIterator](),ghi=rl._writeToOutput?.bind(rl);let kin='';
if(ghi)rl._writeToOutput=s=>kin&&!/^\r?\n$/.test(s)?process.stdout.write(`\r${kin}${'*'.repeat(rl.line.length)}\x1b[K`):ghi(s);
const hoi=async(t,an)=>{if(TTY){kin=an?t:'';rl.setPrompt(t);process.stdout.write(t)}else process.stdout.write(t);const r=await dong.next();kin='';if(!TTY&&an)process.stdout.write('\n');return (r.value??'').trim()};
// Gõ sai thì hỏi lại. Khi chạy tự động, không có người gõ, thì dừng luôn.
const lap=async f=>{for(;;)try{return await f()}catch(x){if(!TTY)throw x;console.log('CHƯA ĐƯỢC:',x.message,'Mời gõ lại.')}};
try{await nangCap();await kiemCheDo();console.log(`Cơ sở dữ liệu ${C.thu?'BẢN THỬ':'BẢN THẬT'}`);const [ten,email]=await lap(async()=>{const ten=await hoi('Tên của bạn: '),email=(await hoi('Email đăng nhập: ')).toLowerCase();if(!ten||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('Tên hoặc email chưa đúng.');return[ten,email]});
 if(TTY)console.log('Hãy tắt bộ gõ tiếng Việt trước khi gõ mật khẩu (Windows: bấm phím Windows và phím cách, chọn ENG).');
 const a=await lap(async()=>{const a=await hoi('Mật khẩu, từ 12 ký tự (chỉ hiện dấu *): ',1),y=matKhauYeu(a);if(y)throw new Error(y);if(a!==await hoi('Gõ lại mật khẩu: ',1))throw new Error('Hai lần gõ không giống nhau.');return a});
 const r=(await q("insert into nguoi_dung(ten,email,mat_khau,vai) values($1,$2,$3,'quan_tri') on conflict(email) do update set ten=$1,mat_khau=$3,vai='quan_tri',hoat_dong=true,phai_doi=false returning id",[ten,email,await bamMK(a)]))[0];await q('delete from phien where nguoi_dung_id=$1',[r.id]);await q("insert into nhat_ky(viec,doi_tuong) values('Tạo hoặc đặt lại quản trị viên bằng lệnh máy chủ',$1)",[email]);console.log('Xong. Đăng nhập tại',C.diaChi+'/admin')}catch(x){console.error('LỖI:',x.message);process.exitCode=1}
rl.close();await be.end();
