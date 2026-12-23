-- meaningful words in a report; simple plural trimming and color spelling
create or replace function match_words(t text) returns text[] language sql immutable as $$
 select coalesce(array_agg(distinct case w when 'gray' then 'grey' when 'navy' then 'blue' else w end), '{}')
 from (select regexp_replace(x, 's$', '') w from regexp_split_to_table(lower(t), '[^a-z0-9]+') x) q
 where length(w) > 2 and w <> all(array['the','and','with','for','from','near','inside','this','that','was','has','have','lost','found','left','item','one','colour','color','named','some','very','last','seen','library','hostel','block','room','desk','hall','please']) $$;

create or replace function on_item() returns trigger language plpgsql security definer set search_path=public as $$
declare o items; a text[]; b text[]; shared text[]; ca text[]; cb text[]; same_cat boolean; same_color boolean;
 colors text[] := array['red','blue','green','black','white','yellow','orange','purple','pink','brown','grey','silver','gold','maroon'];
begin
 a := match_words(new.title||' '||new.description);
 ca := array(select unnest(a) intersect select unnest(colors));
 for o in select * from items where type<>new.type and status='active' and user_id<>new.user_id loop
  b := match_words(o.title||' '||o.description);
  cb := array(select unnest(b) intersect select unnest(colors));
  -- both name a color and none agrees: not the same thing
  continue when cardinality(ca)>0 and cardinality(cb)>0 and not ca && cb;
  shared := array(select unnest(a) intersect select unnest(b) except select unnest(colors));
  same_cat := lower(o.category)=lower(new.category);
  same_color := ca && cb;
  continue when not ((cardinality(shared)>0 and (same_cat or same_color)) or (same_cat and same_color));
  insert into notifications(user_id,kind,title,body,item_id) values
   (o.user_id,'match','Potential Item Match', new.title||' was reported '||new.type||' at '||new.location||'. It may match your '||o.title||'.', new.id),
   (new.user_id,'match','Potential Item Match', o.title||' was reported '||o.type||' at '||o.location||'. It may match your '||new.title||'.', o.id);
 end loop;
 return new;
end $$;
