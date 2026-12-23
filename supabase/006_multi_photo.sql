alter table items add column if not exists image_urls text[] not null default '{}';
update items set image_urls = array[image_url] where image_url is not null and image_urls = '{}';
