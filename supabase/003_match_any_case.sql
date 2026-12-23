create or replace function on_item() returns trigger language plpgsql security definer set search_path=public as $$ begin
 insert into notifications(user_id,kind,title,body,item_id) select user_id,'match','Potential Item Match',new.title||' was reported '||new.type||' at '||new.location||'.',new.id from items where lower(category)=lower(new.category) and type<>new.type and status='active' and user_id<>new.user_id;
 return new; end $$;
