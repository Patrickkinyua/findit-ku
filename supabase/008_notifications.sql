alter table profiles add column if not exists sms_alerts boolean not null default true;
alter table notifications add column if not exists sms_sent boolean not null default false;
create table if not exists push_tokens(token text primary key, user_id uuid not null references auth.users on delete cascade);
alter table push_tokens enable row level security;
drop policy if exists t1 on push_tokens; drop policy if exists t2 on push_tokens;
create policy t1 on push_tokens for select to authenticated using(user_id=auth.uid());
create policy t2 on push_tokens for delete to authenticated using(user_id=auth.uid());
-- a phone may change accounts, so saving moves the token to the current user
create or replace function save_push_token(t text) returns void language sql security definer set search_path=public as $$
 insert into push_tokens(token,user_id) values(t,auth.uid()) on conflict(token) do update set user_id=auth.uid() $$;
revoke execute on function save_push_token from public, anon; grant execute on function save_push_token to authenticated;

create or replace function on_reunited() returns trigger language plpgsql security definer set search_path=public as $$ begin
 insert into notifications(user_id,kind,title,body,item_id,claim_id)
 select claimant_id,'status','Item Reunited',new.title||' was marked as returned.',new.id,id from claims where item_id=new.id and status='accepted';
 return new; end $$;
drop trigger if exists t_reunited on items;
create trigger t_reunited after update of status on items for each row when (old.status<>'reunited' and new.status='reunited') execute function on_reunited();
