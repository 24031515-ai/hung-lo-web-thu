/* DÙNG CHUNG: chạy được cả trên máy chủ (dựng HTML) và trong trình duyệt. Không gọi window, document ở mức ngoài cùng. */
var trong0=()=>({lang:'vi',thu:false,still:0,price:{adult:null,child:null,gMin:null,gPct:null},tuoi:['',''],moBan:false,contact:{},meet:['',''],slots:[],datTruoc:3,nghiTuan:[1],nghi:[],reviews:[],cms:{},news:[],media:[],src:{},weather:null,dkDuyet:false,luuNgay:null,trucTuyen:false,tt:'mo-phong',trial:[0,0,0,0,0],draft:null,quiz:{},don:null,hc:null,chat:null,thu0:null});
var S=trong0();
var u=r=>'/'+S.lang+'/'+(r==='trang-chu'?'':r);
var _=(vi,en)=>S.lang==='en'?en:vi, L=a=>Array.isArray(a)?(S.lang==='en'?(a[1]||a[0]):a[0]):a;
var esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
var LOC=()=>S.lang==='en'?'en-GB':'vi-VN';
var vnd=n=>n==null?'—':new Intl.NumberFormat('vi-VN').format(Math.round(n))+' ₫';
var ngay=(t,o)=>new Intl.DateTimeFormat(LOC(),Object.assign({timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric'},o||{})).format(new Date(t));
var gio=t=>new Intl.DateTimeFormat(LOC(),{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(t));
var ngaygio=t=>ngay(t)+' '+gio(t);
var isoVN=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
var slotT=s=>+new Date(s.date+'T'+s.time+':00+07:00');
var GIAM=()=>!!S.still||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches);
var cms=(k,def)=>S.cms[k]||def;
var bo=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');

var TT={hold:['Đang giữ chỗ – chờ thanh toán','Seats held – awaiting payment'],unknown:['Chưa rõ kết quả thanh toán – đang kiểm tra','Payment result unknown – being checked'],expired:['Hết thời gian giữ chỗ','Hold expired'],paid:['Đã thanh toán – chờ nhân viên xác nhận','Paid – awaiting staff confirmation'],review:['Đã nhận tiền muộn – cần đối soát','Late payment – needs reconciliation'],confirmed:['Đã xác nhận tour','Tour confirmed'],refunding:['Đang hoàn tiền','Refund in progress'],refunded:['Đã hoàn tiền','Refunded']};
var rep2=(n,f)=>Array.from({length:n},(_,i)=>f(i));
var CHINHSACH0=['Sau khi đặt, khách không thể tự hủy lịch. Bạn thanh toán 100% trước. Ban tổ chức sẽ xác nhận đơn sau khi nhận thanh toán.','Once booked, you cannot cancel the date yourself. You pay 100% in advance. The organiser confirms the booking after receiving your payment.'];
/* Đặt trước ngày đi bao nhiêu ngày: chủ trang đặt trong quản trị, máy chủ mới là nơi chặn */
var cauDatTruoc=()=>{const n=S.datTruoc,d=ngay(Date.now()+n*864e5);return n?_(`Bạn cần đặt trước ngày đi ít nhất ${n} ngày. Hôm nay bạn đặt được tour từ ngày ${d} trở đi.`,`Please book at least ${n} day${n>1?'s':''} before the tour date. Today you can book tours from ${d} onwards.`):_('Bạn đặt được cho tới lúc tour bắt đầu, nếu khung giờ còn chỗ.','You can book until the tour starts, if there are places left.')};
/* Lịch nghỉ: 1 là thứ Hai, 7 là Chủ nhật */
var THU7=[['thứ Hai','Monday'],['thứ Ba','Tuesday'],['thứ Tư','Wednesday'],['thứ Năm','Thursday'],['thứ Sáu','Friday'],['thứ Bảy','Saturday'],['Chủ nhật','Sunday']],thuMay=d=>new Date(d+'T12:00:00Z').getUTCDay()||7;
var cauNghi=()=>(S.nghiTuan.length?_(`Làng nghỉ ${S.nghiTuan.map(i=>THU7[i-1][0]).join(', ')} hằng tuần để nghỉ ngơi. `,`The village rests every ${S.nghiTuan.map(i=>THU7[i-1][1]).join(', ')}. `):'')+(S.nghi.length?_('Ngày nghỉ khác sắp tới: ','Other upcoming closures: ')+S.nghi.map(d=>ngay(d+'T12:00:00+07:00')).join(', ')+'. ':'')+_('Lịch khác được cập nhật tại web này.','Any other changes are posted on this website.');
/* Dịch vụ đi kèm: dòng có gạch đầu dòng là một ý, dòng kết thúc bằng dấu hai chấm là tên phần */
var dvDong=()=>L(cms('incl',DVKEM)).split('\n').map(x=>x.trim()).filter(Boolean),dvY=d=>(/^[-•–]\s*(.+)/.exec(d)||[])[1];
function dvKem(){let o='',ul=0;for(const d of dvDong()){const y=dvY(d);if(y){if(!ul)o+='<ul class="dv">';ul=1;o+=`<li>${esc(y)}</li>`}else{if(ul)o+='</ul>';ul=0;o+=/:$/.test(d)?`<h3>${esc(d.slice(0,-1))}</h3>`:`<p>${esc(d)}</p>`}}return o+(ul?'</ul>':'')}
var dvCau=()=>{let o='',y0='';for(const d of dvDong()){const y=dvY(d);o+=y?(y0?'; ':' ')+y:(o?'. ':'')+d;y0=y}return o.trim()+'.'};
var chinhSach=()=>cms('policy',CHINHSACH0);
var HOAN=()=>_('Nếu ban tổ chức không thể cung cấp dịch vụ, nhân viên ghi lý do, báo cho bạn và lập yêu cầu hoàn tiền. Đơn ở trạng thái “Đang hoàn tiền” cho tới khi khoản hoàn được chuyển xong, sau đó mới chuyển sang “Đã hoàn tiền”.','If the organiser cannot provide the tour, staff record the reason, tell you and file a refund. The booking stays at “Refund in progress” until the money has been sent back, and only then becomes “Refunded”.');
/* Tính tiền. Máy chủ gọi đúng hàm này; con số trình duyệt tính chỉ để xem trước.
   Ưu đãi đoàn và mã chuyến sau không cộng dồn: lấy mức cao hơn. */
function tinhGia(p,d){if(p.adult==null||p.child==null)return null;const a=+d.adult||0,c=+d.child||0,n=a+c,sub=a*p.adult+c*p.child,doan=d.group&&p.gMin&&p.gPct&&n>=p.gMin?p.gPct:0,pct=Math.max(doan,+d.pct||0),giam=Math.round(sub*pct/100);return {n,sub,giam,total:sub-giam,pAdult:p.adult,pChild:p.child,gPct:pct,kieu:!pct?'':doan>=(+d.pct||0)?'doan':'ma'}}
/* Nội dung thư, theo ngôn ngữ của đơn */
function mauThu(o,k,x){const f=_,dt=o.date.split('-').reverse().join('/')+' '+o.time,hen=L(x.hen),goi=x.lh?.hotline?'\n\n'+f('Số liên hệ: ','Phone: ')+x.lh.hotline:'';
 const ct=f(`Mã đơn: ${o.id}\nThời gian: ${dt} (giờ Việt Nam)\nSố khách: ${o.adult} người lớn, ${o.child} trẻ em\nTổng tiền: ${vnd(o.price.total)}`,`Booking: ${o.id}\nTime: ${dt} (Vietnam time)\nGuests: ${o.adult} adults, ${o.child} children\nTotal: ${vnd(o.price.total)}`);
 const cs=f('Chính sách áp dụng lúc đặt:','Policy at the time of booking:')+'\n'+o.terms,ch=f(`Chào ${o.name},`,`Hello ${o.name},`)+'\n\n',xem='\n\n'+f('Xem đơn bằng liên kết riêng của bạn (đừng chuyển tiếp thư này):','Open your booking with this private link (please do not forward it):')+'\n'+x.lk+goi;
 const B={paid:()=>[f('Biên nhận thanh toán ','Payment receipt ')+o.id,ch+f('Chúng tôi đã nhận khoản thanh toán của bạn.','We have received your payment.')+'\n'+ct+'\n\n'+f(`Trạng thái: ${TT.paid[0]}. Đây chưa phải xác nhận tour. Nhân viên sẽ kiểm tra rồi gửi thư riêng.`,`Status: ${TT.paid[1]}. This is not yet a tour confirmation. Staff will check it and write to you separately.`)+'\n\n'+cs+xem],
  review:()=>[f('Đã nhận tiền, cần kiểm tra thêm ','Payment received, needs checking ')+o.id,ch+f(`Chúng tôi đã nhận ${vnd(o.nhan)}, nhưng khoản này chưa khớp với đơn hoặc về sau khi hết chỗ. Nhân viên sẽ liên hệ để sắp xếp hoặc hoàn tiền. Bạn đừng chuyển thêm tiền.`,`We received ${vnd(o.nhan)}, but it does not match the booking or arrived after the session filled up. Staff will contact you to arrange the tour or a refund. Please do not send more money.`)+'\n\n'+ct+xem],
  confirmed:()=>[f('Đã xác nhận tour ','Tour confirmed ')+o.id,ch+f('Tour của bạn đã được xác nhận.','Your tour is confirmed.')+'\n'+ct+'\n\n'+f('Điểm hẹn: ','Meeting point: ')+(hen||f('chờ ban tổ chức duyệt, sẽ báo bổ sung','awaiting approval; we will write again'))+'\n'+f('Nhận sổ: mỗi du khách nhận một sổ giấy có tên và mã riêng khi đến làng.\nMang theo: nước uống, giày dễ đi, trang phục kín đáo cho nơi thờ tự.','Booklets: each visitor receives a paper passport with their own name and code on arrival.\nBring water, comfortable shoes and modest clothing for places of worship.')+'\n\n'+cs+xem],
  refunding:()=>[f('Ban tổ chức không thể phục vụ ','We cannot provide your tour ')+o.id,ch+f(`Chúng tôi xin lỗi vì không thể phục vụ tour này.\nLý do: ${o.refund?.why}`,`We are sorry that we cannot provide this tour.\nReason: ${o.refund?.why}`)+'\n'+ct+'\n\n'+f(`Yêu cầu hoàn ${vnd(o.refund?.amt)} đã được lập. Khoản tiền chưa được hoàn ở thời điểm gửi thư. Chúng tôi sẽ báo khi chuyển xong.`,`A refund of ${vnd(o.refund?.amt)} has been filed. The money has not been returned yet. We will write once it has been sent.`)+xem],
  refunded:()=>[f('Đã hoàn tiền ','Refund completed ')+o.id,ch+f(`Chúng tôi đã chuyển hoàn ${vnd(o.refund?.amt)} cho đơn ${o.id}.`,`We have refunded ${vnd(o.refund?.amt)} for booking ${o.id}.`)+xem],
  otp:()=>[f('Mã xác thực hộ chiếu','Passport verification code'),f(`Mã xác thực là ${x.them}. Mã dùng một lần trong 10 phút. Nếu bạn không yêu cầu, hãy bỏ qua thư này.`,`Your verification code is ${x.them}. It works once, within 10 minutes. If you did not ask for it, please ignore this email.`)]}[k]();
 return S.thu?['[BẢN THỬ] '+B[0],B[1]+'\n\n'+f('Đây là thư của bản thử, không phải giao dịch thật.','This is a trial message, not a real transaction.')]:B}
/* Trạng thái nghe, dùng khi vẽ; phần phát tiếng nằm ở trinh-duyet.js */
var AT={on:false,ctx:null,bus:null,bg:null,tram:0,timers:[],rec:null,recEl:null},TM={i:-1,cau:[],k:0,play:false,auto:false,id:0};
function tenNen(i){return i===1?(AT.rec?_('Bản ghi Hát Xoan: ','Xoan recording: ')+AT.rec.credit:_('Chưa có bản ghi Hát Xoan được phép dùng, nên trạm này để lặng','No licensed Xoan recording yet, so this stop stays silent')):i===2?_('Tiếng chày giã bánh, âm mô phỏng','Pestle beats, simulated sound'):_('Tiếng chim và gió, âm mô phỏng','Birds and wind, simulated sound')}
var dAnh=k=>'/anh/'+k+'.jpg',dPhim=k=>'/phim/'+k+'.mp4';
/* Người gác cổng: lần sau mở link mà nơi thuê báo 502 thì trình duyệt tự thử lại và hiện trang chờ */
var gacCong=()=>{if('serviceWorker' in navigator)navigator.serviceWorker.register('/canh-cong.js').catch(()=>{})};
