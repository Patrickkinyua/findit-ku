create table if not exists likes(item_id uuid references items on delete cascade, user_id uuid default auth.uid() references auth.users on delete cascade, primary key(item_id, user_id));
alter table likes enable row level security;
create policy l1 on likes for select to authenticated using(true);
create policy l2 on likes for insert to authenticated with check(user_id=auth.uid());
create policy l3 on likes for delete to authenticated using(user_id=auth.uid());
