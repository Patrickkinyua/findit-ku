alter table claims add column if not exists status text not null default 'pending' check(status in('pending','accepted','rejected'));

create or replace function check_claim() returns trigger language plpgsql security definer set search_path=public as $$ begin
 new.status := 'pending';
 if not exists(select 1 from items where id=new.item_id and status='active' and user_id<>new.claimant_id) then raise exception 'This item cannot be claimed'; end if;
 if exists(select 1 from claims where item_id=new.item_id and claimant_id=new.claimant_id and status<>'rejected') then raise exception 'You already claimed this item'; end if;
 return new; end $$;
drop trigger if exists t_check_claim on claims;
create trigger t_check_claim before insert on claims for each row execute function check_claim();

create or replace function decide_claim(claim uuid, accept boolean) returns void language plpgsql security definer set search_path=public as $$
declare c claims; i items; begin
 select * into c from claims where id=claim;
 select * into i from items where id=c.item_id and user_id=auth.uid() and status='active' for update;
 if i.id is null then raise exception 'Not allowed'; end if;
 select * into c from claims where id=claim;
 if accept then
  if c.status<>'pending' then raise exception 'This claim was already decided'; end if;
  if exists(select 1 from claims where item_id=i.id and status='accepted') then raise exception 'Another claim is already accepted'; end if;
 elsif c.status='rejected' then return;
 end if;
 update claims set status=case when accept then 'accepted' else 'rejected' end where id=claim;
 insert into notifications(user_id,kind,title,body,item_id,claim_id) values(c.claimant_id,'status',
  case when accept then 'Claim Accepted' else 'Claim Rejected' end,
  'Your claim for '||i.title||case when accept then ' was accepted. Show your handoff code when you meet.' else ' was not accepted.' end, i.id, c.id);
end $$;

create or replace function confirm_handoff(claim uuid, entered text) returns boolean language plpgsql security definer set search_path=public as $$ declare i uuid; begin
 select c.item_id into i from claims c join claim_codes k on k.claim_id=c.id join items t on t.id=c.item_id where c.id=claim and c.status='accepted' and k.code=entered and t.user_id=auth.uid();
 if i is null then return false; end if;
 update items set status='reunited' where id=i; return true; end $$;

revoke execute on function decide_claim, confirm_handoff from public, anon;
grant execute on function decide_claim, confirm_handoff to authenticated;
