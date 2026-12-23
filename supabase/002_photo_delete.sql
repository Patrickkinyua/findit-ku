create policy s2 on storage.objects for select to authenticated using(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy s3 on storage.objects for delete to authenticated using(bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
