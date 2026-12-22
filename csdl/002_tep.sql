-- Tệp tải lên, cắt từng phần 1 MB. Nơi thuê không có ổ đĩa riêng (Render miễn phí) xóa ổ đĩa mỗi lần khởi động lại, nên bản gốc nằm ở đây.
create table tu_lieu_tep(tep text not null references tu_lieu(tep) on delete cascade, phan int not null, du_lieu bytea not null, primary key(tep,phan));
alter table tu_lieu_tep alter column du_lieu set storage external;
