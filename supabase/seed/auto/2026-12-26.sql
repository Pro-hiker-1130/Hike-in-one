insert into public.catalog_products (brand, name, model, category, weight_g, specs, description, source_url, origin) values
('Rab', 'Downpour Mountain Waterproof Pants', 'Men''s M', 'Clothing', 271, '{"waterproof": true}', 'Lightweight waterproof overtrousers. Listed weight is 271 g (9.6 oz) for a medium on Rab''s UK site; other retailers list 190 to 262 g for related Downpour pants.', 'https://rab.equipment/uk/mens-downpour-mountain-waterproof-pants', 'seed'),
('Berghaus', 'Hyper 140 Jacket', 'Men''s M', 'Clothing', 138, '{"waterproof": true}', 'Ultralight waterproof shell. Listed weight is 138 g for a medium on Berghaus.', 'https://www.berghaus.com/mens-hyper-140-waterproof-jacket/422359.html', 'seed')
on conflict (normalized_key) do nothing;
