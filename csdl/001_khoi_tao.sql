-- Lược đồ Bản B. Mọi thời điểm lưu timestamptz; tiền VND lưu số nguyên.
create table he_thong(khoa text primary key, gia_tri jsonb not null, sua_luc timestamptz not null default now());

create table nguoi_dung(id serial primary key, ten text not null, email text not null unique check(email=lower(email)), mat_khau text not null,
  vai text not null check(vai in('quan_tri','nhan_vien')), quyen text[] not null default '{}', hoat_dong boolean not null default true, phai_doi boolean not null default false, tao_luc timestamptz not null default now());
create table phien(bam text primary key, nguoi_dung_id int not null references nguoi_dung on delete cascade, het_han timestamptz not null, tao_luc timestamptz not null default now());

create table suat(id serial primary key, ngay date not null, gio time not null, cho int not null check(cho>0), tam_dung boolean not null default false, tao_luc timestamptz not null default now(), unique(ngay,gio));
create table ngay_nghi(ngay date primary key, ly_do text not null default '');
-- Mỗi lần đổi giá thêm một dòng mới; dòng mới nhất đang áp dụng, dòng cũ giữ làm lịch sử
create table gia(id serial primary key, nguoi_lon bigint not null check(nguoi_lon>=0), tre_em bigint not null check(tre_em>=0), doan_tu int check(doan_tu>0), doan_giam int check(doan_giam between 1 and 100), nguoi_dung_id int references nguoi_dung, tao_luc timestamptz not null default now(), check((doan_tu is null)=(doan_giam is null)));

create table don(id text primary key, khoa_lap text not null unique, suat_id int not null references suat, nguoi_lon int not null check(nguoi_lon>=0), tre_em int not null check(tre_em>=0), doan boolean not null default false,
  gia jsonb not null, tong bigint not null check(tong>=0), dieu_khoan text not null, dong_y_luc timestamptz not null, ngon_ngu text not null check(ngon_ngu in('vi','en')),
  ten text not null, dien_thoai text not null, email text not null, ghi_chu text not null default '',
  trang_thai text not null check(trang_thai in('hold','unknown','expired','paid','review','confirmed','refunding','refunded')), giu_toi timestamptz not null, thuong_id int, tao_luc timestamptz not null default now(), an_danh_luc timestamptz, check(nguoi_lon+tre_em>0));
create index on don(suat_id,trang_thai); create index on don(tao_luc);
create table don_lich_su(id bigserial primary key, don_id text not null references don on delete cascade, viec text not null, nguoi_dung_id int references nguoi_dung, ghi_chu text not null default '', luc timestamptz not null default now());

create table thanh_toan(id bigserial primary key, don_id text references don, kenh text not null, ma_giao_dich text not null, ma_ngoai text unique, so_tien bigint not null check(so_tien>=0), ket_qua text not null check(ket_qua in('ok','fail','mat')), noi_dung text not null default '', nguoi_dung_id int references nguoi_dung, luc timestamptz not null default now());
-- Chống ghi hai lần cùng một giao dịch ngân hàng, kể cả khi vừa nhập tay vừa có thông báo tự động
create unique index thanh_toan_mot_lan on thanh_toan(ma_giao_dich,so_tien) where ket_qua='ok';
create index on thanh_toan(don_id);
create table hoan_tien(id serial primary key, don_id text not null references don, loai text not null check(loai in('toan_bo','thua')), so_tien bigint not null check(so_tien>0), ly_do text not null, trang_thai text not null default 'dang' check(trang_thai in('dang','loi','xong')), ma_giao_dich text, nguoi_dung_id int references nguoi_dung, tao_luc timestamptz not null default now(), xong_luc timestamptz, check(trang_thai<>'xong' or (ma_giao_dich is not null and xong_luc is not null)));
create unique index hoan_tien_mot_yeu_cau on hoan_tien(don_id) where trang_thai<>'xong';

create table tram(id int primary key check(id between 1 and 5), ten_vi text not null, ten_en text not null);
insert into tram values(1,'Đình và miếu cổ','The communal house and old shrine'),(2,'Hát Xoan','Xoan singing'),(3,'Bánh chưng, bánh giầy','Bánh chưng and bánh giầy'),(4,'Xưởng mì gạo','The rice noodle workshop'),(5,'Nhà cổ','The old house');
create table du_khach(id serial primary key, don_id text not null references don on delete cascade, thu_tu int not null, ten text not null default '', tre_em boolean not null, unique(don_id,thu_tu));
-- Chỉ lưu dấu băm của mã sổ. Mã đầy đủ hiện đúng một lần khi cấp.
create table ho_chieu(id serial primary key, du_khach_id int not null unique references du_khach on delete cascade, ma_bam text not null unique, ma_cuoi text not null, phien_ban int not null default 1, cap_boi int references nguoi_dung, cap_luc timestamptz not null default now(), xong_luc timestamptz, xong_boi int references nguoi_dung, ly_do text not null default '', qua_luc timestamptz, qua_boi int references nguoi_dung, check(qua_luc is null or xong_luc is not null));
create table tien_trinh(ho_chieu_id int not null references ho_chieu on delete cascade, tram_id int not null references tram, luc timestamptz not null default now(), primary key(ho_chieu_id,tram_id));
create table thuong(id serial primary key, ho_chieu_id int not null unique references ho_chieu on delete cascade, ma text not null unique, giam int not null check(giam between 1 and 100), het_han timestamptz not null, tao_luc timestamptz not null default now());
alter table don add foreign key(thuong_id) references thuong on delete set null;
-- Một mã ưu đãi chỉ nằm trong một đơn còn hiệu lực
create unique index thuong_mot_don on don(thuong_id) where trang_thai not in('expired','refunded');
create table otp(ho_chieu_id int primary key references ho_chieu on delete cascade, bam text not null, het_han timestamptz not null, lan int not null default 0);
create table danh_gia(id serial primary key, ho_chieu_id int not null unique references ho_chieu on delete cascade, ten text not null default '', sao int not null check(sao between 1 and 5), noi_dung text not null, cong_khai boolean not null, trang_thai text not null default 'cho' check(trang_thai in('cho','duyet','an')), bao_cao int not null default 0, tao_luc timestamptz not null default now());

create table bai(khoa text primary key, nhap jsonb, xuat_ban jsonb, sua_luc timestamptz not null default now());
create table bai_lich_su(id serial primary key, khoa text not null references bai on delete cascade, noi_dung jsonb not null, nguoi_dung_id int references nguoi_dung, luc timestamptz not null default now());
create table tin(id serial primary key, loai text not null check(loai in('ev','news')), ngay date not null, tieu_de jsonb not null, noi_dung jsonb not null, nguon_url text not null default '', dang boolean not null default false, tao_luc timestamptz not null default now());
create table nguon(khoa text primary key, tieu_de text not null, co_quan text not null, url text not null, ngay_dang text not null default '', ngay_truy_cap text not null default '', ho_tro text not null default '', da_doc boolean not null default false, duyet_boi int references nguoi_dung, duyet_luc timestamptz);
create table tu_lieu(id serial primary key, loai text not null check(loai in('anh','360','xoan','video')), tep text not null unique, kieu text not null, mo_ta jsonb not null, tac_gia text not null, quyen text not null, dang boolean not null default true, tao_luc timestamptz not null default now());
create table hoi_dap(id serial primary key, tu_khoa text not null, chu_de jsonb not null, tra_loi jsonb not null, bat boolean not null default true);

create table hoi_thoai(id text primary key, ngon_ngu text not null, nhan_vien boolean not null default false, phu_trach int references nguoi_dung, moi boolean not null default false, tao_luc timestamptz not null default now(), sua_luc timestamptz not null default now());
create table tin_nhan(id bigserial primary key, hoi_thoai_id text not null references hoi_thoai on delete cascade, vai text not null check(vai in('k','b','n','h')), noi_dung text not null, muc text, nguon text, rieng boolean not null, luc timestamptz not null default now());
create index on tin_nhan(hoi_thoai_id,id);
create table ghi_chu(id serial primary key, hoi_thoai_id text not null references hoi_thoai on delete cascade, nguoi_dung_id int references nguoi_dung, noi_dung text not null, luc timestamptz not null default now());

create table thu(id bigserial primary key, don_id text references don on delete cascade, loai text not null, toi text not null, tieu_de text not null, noi_dung text not null, trang_thai text not null default 'cho' check(trang_thai in('cho','gui','loi','mo_phong')), so_lan int not null default 0, loi text not null default '', thu_lai_luc timestamptz not null default now(), tao_luc timestamptz not null default now(), gui_luc timestamptz);
create unique index thu_mot_lan on thu(don_id,loai) where loai in('paid','confirmed','refunding','refunded','review');
create index on thu(trang_thai,thu_lai_luc);

create table luot(ngay date not null, trang text not null, so int not null default 0, primary key(ngay,trang));
create table nhat_ky(id bigserial primary key, luc timestamptz not null default now(), nguoi_dung_id int references nguoi_dung, viec text not null, doi_tuong text not null default '', chi_tiet text not null default '');
create index on nhat_ky(luc);
