-- T8.2: referensi profil pada data bersama tidak boleh menghalangi
-- penghapusan akun. Jejak pembuat/pengguna undangan dan aktor perubahan
-- tanggal dilepas (set null), bukan memblokir atau menghapus data garasi.
alter table invites alter column created_by drop not null;

alter table invites drop constraint invites_created_by_fkey;
alter table invites add constraint invites_created_by_fkey
  foreign key (created_by) references profiles(id) on delete set null;

alter table invites drop constraint invites_used_by_fkey;
alter table invites add constraint invites_used_by_fkey
  foreign key (used_by) references profiles(id) on delete set null;

alter table vehicles drop constraint vehicles_created_by_fkey;
alter table vehicles add constraint vehicles_created_by_fkey
  foreign key (created_by) references profiles(id) on delete set null;

alter table tax_events drop constraint tax_events_actor_user_id_fkey;
alter table tax_events add constraint tax_events_actor_user_id_fkey
  foreign key (actor_user_id) references profiles(id) on delete set null;
