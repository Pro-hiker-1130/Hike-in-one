insert into public.catalog_products (brand, name, model, category, weight_g, specs, description, source_url, origin) values
('Black Diamond', 'Alpine Light Pants', 'Men''s', 'Clothing', 290, '{"waterproof": false}', 'Lightweight softshell alpine and hiking pants. Listed weight is 290 g at EMS and Altitude Sports; REI lists 10.97 oz.', 'https://www.ems.com/black-diamond-mens-alpine-light-softshell-pants/2027505.html', 'seed'),
('Smartwool', 'Merino 250 Baselayer Crew', 'Men''s', 'Clothing', 276, '{"waterproof": false}', 'Midweight merino base layer top. Listed garment weight is 276 g (9.74 oz) at Fleet Feet and Public Lands.', 'https://www.fleetfeet.com/products/mens-smartwool-250-baselayer-crew', 'seed')
on conflict (normalized_key) do nothing;
