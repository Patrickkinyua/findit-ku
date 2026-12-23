create table profiles(id uuid primary key references auth.users on delete cascade, full_name text not null, reg_no text not null, campus text, phone text, email text, hostel text, avatar_url text);
create table items(id uuid primary key default gen_random_uuid(), ref serial, user_id uuid not null default auth.uid() references profiles on delete cascade, type text not null check(type in('lost','found')), title text not null, category text not null, location text not null, description text not null, image_url text, status text not null default 'active' check(status in('active','reunited')), created_at timestamptz default now());
create table claims(id uuid primary key default gen_random_uuid(), item_id uuid not null references items on delete cascade, claimant_id uuid not null default auth.uid() references profiles on delete cascade, proof text not null, point text not null, pickup text not null, created_at timestamptz default now());
create table claim_codes(claim_id uuid primary key references claims on delete cascade, code text not null);
create table notifications(id uuid primary key default gen_random_uuid(), user_id uuid references profiles on delete cascade, kind text, title text, body text, item_id uuid references items on delete cascade, claim_id uuid, read boolean default false, created_at timestamptz default now());

alter table profiles enable row level security; alter table items enable row level security; alter table claims enable row level security; alter table claim_codes enable row level security; alter table notifications enable row level security;
create policy p1 on profiles for select to authenticated using(true);
create policy p2 on profiles for update using(id=auth.uid());
create policy i1 on items for select to authenticated using(true);
create policy i2 on items for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy c1 on claims for select using(claimant_id=auth.uid() or exists(select 1 from items i where i.id=item_id and i.user_id=auth.uid()));
create policy c2 on claims for insert with check(claimant_id=auth.uid());
create policy k1 on claim_codes for select using(exists(select 1 from claims c where c.id=claim_id and c.claimant_id=auth.uid()));
create policy n1 on notifications for select using(user_id=auth.uid());
create policy n2 on notifications for update using(user_id=auth.uid());

create function on_user() returns trigger language plpgsql security definer set search_path=public as $$ begin
 if new.email not ilike '%@students.ku.ac.ke' then raise exception 'Use your KU student email'; end if;
 insert into profiles(id,full_name,reg_no,campus,phone,email) values(new.id,new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'reg_no',new.raw_user_meta_data->>'campus',new.raw_user_meta_data->>'phone',new.email);
 return new; end $$;
create trigger t_user after insert on auth.users for each row execute function on_user();

create function on_claim() returns trigger language plpgsql security definer set search_path=public as $$ begin
 insert into claim_codes values(new.id, lpad((random()*999999)::int::text,6,'0'));
 insert into notifications(user_id,kind,title,body,item_id,claim_id) select i.user_id,'claim','Claim Request Received',p.full_name||' submitted proof for your '||i.title||' report: "'||new.proof||'". Meet: '||new.point||', '||new.pickup||'.',i.id,new.id from items i, profiles p where i.id=new.item_id and p.id=new.claimant_id;
 return new; end $$;
create trigger t_claim after insert on claims for each row execute function on_claim();

create function on_item() returns trigger language plpgsql security definer set search_path=public as $$ begin
 insert into notifications(user_id,kind,title,body,item_id) select user_id,'match','Potential Item Match',new.title||' was reported '||new.type||' at '||new.location||'.',new.id from items where lower(category)=lower(new.category) and type<>new.type and status='active' and user_id<>new.user_id;
 return new; end $$;
create trigger t_item after insert on items for each row execute function on_item();

create function confirm_handoff(claim uuid, entered text) returns boolean language plpgsql security definer set search_path=public as $$ declare i uuid; begin
 select c.item_id into i from claims c join claim_codes k on k.claim_id=c.id join items t on t.id=c.item_id where c.id=claim and k.code=entered and t.user_id=auth.uid();
 if i is null then return false; end if;
 update items set status='reunited' where id=i; return true; end $$;
create function delete_me() returns void language sql security definer as $$ delete from auth.users where id=auth.uid() $$;
revoke execute on function delete_me, confirm_handoff from public, anon; grant execute on function delete_me, confirm_handoff to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('photos','photos',true,5242880,'{image/jpeg,image/png}');
create policy s1 on storage.objects for insert to authenticated with check(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy s2 on storage.objects for select to authenticated using(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy s3 on storage.objects for delete to authenticated using(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
