create extension if not exists pgcrypto;

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  logo_url text,
  vehicle_type text not null check (vehicle_type in ('car', 'bike'))
);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete restrict,
  name text not null,
  slug text not null unique,
  vehicle_type text not null check (vehicle_type in ('car', 'bike')),
  body_type text not null,
  image_url text,
  gallery_image_urls text[] not null default '{}'::text[],
  expert_verdict text,
  is_popular boolean not null default false
);

alter table public.vehicles
  add column if not exists gallery_image_urls text[] not null default '{}'::text[];

create table if not exists public.variants (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  variant_name text not null,
  fuel_type text not null check (fuel_type in ('Petrol', 'Diesel', 'CNG', 'Electric')),
  transmission text not null,
  ex_showroom_price numeric(12, 2) not null check (ex_showroom_price > 0),
  engine_cc numeric(8, 2),
  max_power_bhp numeric(8, 2),
  max_torque_nm numeric(8, 2),
  claimed_mileage numeric(8, 2),
  real_world_mileage numeric(8, 2),
  zero_to_hundred_sec numeric(8, 2),
  ground_clearance_mm numeric(8, 2),
  boot_space_litres numeric(8, 2),
  seating_capacity integer,
  fuel_tank_litres numeric(8, 2),
  airbags_count integer,
  ncap_rating numeric(3, 1),
  features jsonb not null default '{}'::jsonb,
  constraint variants_vehicle_variant_unique unique (vehicle_id, variant_name)
);

create table if not exists public.city_tax_rates (
  id uuid primary key default gen_random_uuid(),
  city_name text not null unique,
  rto_percentage numeric(5, 2) not null check (rto_percentage >= 0),
  insurance_percentage numeric(5, 2) not null check (insurance_percentage >= 0)
);

alter table public.brands enable row level security;
alter table public.vehicles enable row level security;
alter table public.variants enable row level security;
alter table public.city_tax_rates enable row level security;

drop policy if exists "Public can read brands" on public.brands;
create policy "Public can read brands"
  on public.brands for select to anon, authenticated using (true);

drop policy if exists "Public can read vehicles" on public.vehicles;
create policy "Public can read vehicles"
  on public.vehicles for select to anon, authenticated using (true);

drop policy if exists "Public can read variants" on public.variants;
create policy "Public can read variants"
  on public.variants for select to anon, authenticated using (true);

drop policy if exists "Public can read city tax rates" on public.city_tax_rates;
create policy "Public can read city tax rates"
  on public.city_tax_rates for select to anon, authenticated using (true);

revoke all on public.brands, public.vehicles, public.variants, public.city_tax_rates from public, anon, authenticated;
grant select on public.brands, public.vehicles, public.variants, public.city_tax_rates to anon, authenticated;

insert into public.brands (name, logo_url, vehicle_type)
values
  ('Toyota', null, 'car'),
  ('Tata', null, 'car'),
  ('Hyundai', null, 'car'),
  ('Maruti Suzuki', null, 'car'),
  ('Mahindra', null, 'car'),
  ('Kia', null, 'car'),
  ('Honda', null, 'car'),
  ('Royal Enfield', null, 'bike'),
  ('Yamaha', null, 'bike'),
  ('TVS', null, 'bike'),
  ('Bajaj', null, 'bike')
on conflict (name) do update
set vehicle_type = excluded.vehicle_type;

insert into public.vehicles (brand_id, name, slug, vehicle_type, body_type, image_url, expert_verdict, is_popular)
select b.id, seed.name, seed.slug, seed.vehicle_type, seed.body_type, seed.image_url, seed.expert_verdict, true
from (
  values
    ('Toyota', 'Land Cruiser 300', 'toyota-land-cruiser-300', 'car', 'Full-size SUV', '/images/toyota-land-cruiser-300-black.jpg', 'A premium full-size 4WD SUV built for long-distance comfort and demanding terrain.'),
    ('Tata', 'Nexon', 'tata-nexon', 'car', 'SUV', '/images/tata-nexon-2023.jpg', 'A practical compact SUV with a strong safety focus and a wide choice of powertrains.'),
    ('Hyundai', 'Creta', 'hyundai-creta', 'car', 'SUV', '/images/hyundai-creta-nline.jpg', 'A comfortable family SUV with a feature-rich cabin and a broad engine and transmission range.'),
    ('Maruti Suzuki', 'Brezza', 'maruti-brezza', 'car', 'SUV', '/images/maruti-brezza-2022.png', 'A city-friendly SUV with an efficient petrol engine, easy ownership, and an available CNG option.'),
    ('Mahindra', 'XUV 3XO', 'mahindra-xuv-3xo', 'car', 'SUV', '/images/mahindra-xuv-3xo-2025.jpg', 'A punchy compact SUV with strong turbo engines and a generous equipment list in higher trims.'),
    ('Kia', 'Seltos', 'kia-seltos', 'car', 'SUV', '/images/kia-seltos.jpg', 'A well-equipped compact SUV with a polished cabin and several engine and gearbox combinations.'),
    ('Honda', 'Elevate', 'honda-elevate', 'car', 'SUV', '/images/honda-elevate-2023.jpg', 'A spacious, straightforward family SUV with a naturally aspirated petrol engine and useful cabin space.'),
    ('Royal Enfield', 'Classic 350', 'royal-enfield-classic-350', 'bike', 'Cruiser', '/images/royal-enfield-classic-350.jpg', 'A relaxed retro roadster suited to unhurried rides, with an easy-going single-cylinder character.'),
    ('Yamaha', 'R15 V4', 'yamaha-r15-v4', 'bike', 'Sports', '/images/yamaha-r15.jpg', 'A fully faired sport bike focused on sharp handling, high-rev performance, and track-inspired styling.'),
    ('TVS', 'Apache RTR 160 4V', 'tvs-apache-rtr-160-4v', 'bike', 'Sports', '/images/tvs-apache-rtr-160-4v.jpg', 'A versatile street bike balancing everyday comfort with engaging performance and useful ride modes.'),
    ('Bajaj', 'Pulsar NS200', 'bajaj-pulsar-ns200', 'bike', 'Sports', '/images/bajaj-pulsar-ns200.jpg', 'A muscular naked street bike for riders who want strong mid-range performance and a planted chassis.')
) as seed(brand_name, name, slug, vehicle_type, body_type, image_url, expert_verdict)
join public.brands b on b.name = seed.brand_name
on conflict (slug) do update set
  brand_id = excluded.brand_id,
  name = excluded.name,
  vehicle_type = excluded.vehicle_type,
  body_type = excluded.body_type,
  image_url = excluded.image_url,
  expert_verdict = excluded.expert_verdict,
  is_popular = excluded.is_popular;

update public.vehicles
set gallery_image_urls = array[
  '/images/toyota-land-cruiser-300-black.jpg',
  '/images/toyota-land-cruiser-300-white.jpg'
]::text[]
where slug = 'toyota-land-cruiser-300';

with seed(
  slug, variant_name, fuel_type, transmission, ex_showroom_price, engine_cc,
  max_power_bhp, max_torque_nm, claimed_mileage, real_world_mileage,
  zero_to_hundred_sec, ground_clearance_mm, boot_space_litres,
  seating_capacity, fuel_tank_litres, airbags_count, ncap_rating, features
) as (
  values
    ('toyota-land-cruiser-300', 'LC 300 ZX Diesel AT', 'Diesel', '10-speed Automatic', 21800000, 3346, 309, 700, null, null, null, null, null, null, null, null, null, '{"abs":true,"adas":true,"sunroof":false,"touchscreen_inches":12.3,"wireless_carplay":true,"cruise_control":true,"camera_360":true}'),
    ('toyota-land-cruiser-300', 'LC 300 GR-S Diesel AT', 'Diesel', '10-speed Automatic', 22500000, 3346, 309, 700, null, null, null, null, null, null, null, null, null, '{"abs":true,"adas":true,"sunroof":false,"touchscreen_inches":12.3,"wireless_carplay":true,"cruise_control":true,"camera_360":true}'),
    ('tata-nexon', 'Smart Petrol MT', 'Petrol', 'Manual', 815000, 1199, 118, 170, 17.44, 14.2, 11.5, 208, 382, 5, 44, 6, 5, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":7,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('tata-nexon', 'Fearless Diesel AMT', 'Diesel', 'AMT', 1235000, 1497, 113, 260, 23.23, 18.5, 12, 208, 382, 5, 44, 6, 5, '{"abs":true,"adas":true,"sunroof":true,"touchscreen_inches":10.25,"wireless_carplay":true,"cruise_control":true,"camera_360":true}'),
    ('hyundai-creta', 'E Petrol MT', 'Petrol', 'Manual', 1111000, 1497, 113, 144, 17.4, 13.5, 12, 190, 433, 5, 50, 6, 3, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":8,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('hyundai-creta', 'SX Diesel AT', 'Diesel', 'Automatic', 1799000, 1493, 116, 250, 19.1, 15.8, 11.5, 190, 433, 5, 50, 6, 3, '{"abs":true,"adas":false,"sunroof":true,"touchscreen_inches":10.25,"wireless_carplay":true,"cruise_control":true,"camera_360":true}'),
    ('maruti-brezza', 'LXi Petrol MT', 'Petrol', 'Manual', 869000, 1462, 101, 137, 17.38, 13.8, 12.5, 198, 328, 5, 48, 6, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":7,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('maruti-brezza', 'ZXi CNG MT', 'CNG', 'Manual', 1329000, 1462, 87, 121, 25.51, 21, 14, 198, 328, 5, 48, 6, null, '{"abs":true,"adas":false,"sunroof":true,"touchscreen_inches":9,"wireless_carplay":true,"cruise_control":true,"camera_360":false}'),
    ('mahindra-xuv-3xo', 'MX1 Petrol MT', 'Petrol', 'Manual', 799000, 1197, 110, 200, 18.89, 14.1, 11, 201, 364, 5, 42, 6, 5, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":7,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('mahindra-xuv-3xo', 'AX7L Diesel AT', 'Diesel', 'Automatic', 1499000, 1497, 115, 300, 21.2, 17.2, 12.2, 201, 364, 5, 42, 6, 5, '{"abs":true,"adas":true,"sunroof":true,"touchscreen_inches":10.25,"wireless_carplay":true,"cruise_control":true,"camera_360":true}'),
    ('kia-seltos', 'HTE Petrol MT', 'Petrol', 'Manual', 1099000, 1497, 113, 144, 17, 13.2, 12, 190, 433, 5, 50, 6, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":8,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('kia-seltos', 'GTX+ Diesel AT', 'Diesel', 'Automatic', 1899000, 1493, 114, 250, 19.1, 15.5, 11.7, 190, 433, 5, 50, 6, null, '{"abs":true,"adas":true,"sunroof":true,"touchscreen_inches":10.25,"wireless_carplay":true,"cruise_control":true,"camera_360":true}'),
    ('honda-elevate', 'SV Petrol MT', 'Petrol', 'Manual', 1191000, 1498, 119, 145, 15.31, 12.2, 11.5, 220, 458, 5, 40, 6, 5, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":8,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('honda-elevate', 'ZX Petrol CVT', 'Petrol', 'CVT', 1651000, 1498, 119, 145, 16.92, 13.1, 12.2, 220, 458, 5, 40, 6, 5, '{"abs":true,"adas":true,"sunroof":true,"touchscreen_inches":10.25,"wireless_carplay":true,"cruise_control":true,"camera_360":true}'),
    ('royal-enfield-classic-350', 'Halcyon', 'Petrol', 'Manual', 193000, 349, 20.2, 27, 35, 30, 10.5, 170, null, 2, 13, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('royal-enfield-classic-350', 'Chrome', 'Petrol', 'Manual', 230000, 349, 20.2, 27, 35, 30, 10.5, 170, null, 2, 13, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('yamaha-r15-v4', 'Standard', 'Petrol', 'Manual', 184000, 155, 18.4, 14.2, 51.4, 42, 11.5, 170, null, 2, 11, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('yamaha-r15-v4', 'M', 'Petrol', 'Manual', 208000, 155, 18.4, 14.2, 51.4, 42, 11.5, 170, null, 2, 11, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('tvs-apache-rtr-160-4v', 'Single Channel ABS', 'Petrol', 'Manual', 124000, 159.7, 17.3, 14.7, 41, 36, 12, 180, null, 2, 12, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('tvs-apache-rtr-160-4v', 'Special Edition', 'Petrol', 'Manual', 152000, 159.7, 17.3, 14.7, 41, 36, 12, 180, null, 2, 12, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('bajaj-pulsar-ns200', 'Standard', 'Petrol', 'Manual', 158000, 199.5, 24.5, 18.7, 36, 32, 9.8, 168, null, 2, 12, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}'),
    ('bajaj-pulsar-ns200', 'Dual Channel ABS', 'Petrol', 'Manual', 175000, 199.5, 24.5, 18.7, 36, 32, 9.8, 168, null, 2, 12, 0, null, '{"abs":true,"adas":false,"sunroof":false,"touchscreen_inches":0,"wireless_carplay":false,"cruise_control":false,"camera_360":false}')
)
insert into public.variants (
  vehicle_id, variant_name, fuel_type, transmission, ex_showroom_price, engine_cc,
  max_power_bhp, max_torque_nm, claimed_mileage, real_world_mileage,
  zero_to_hundred_sec, ground_clearance_mm, boot_space_litres,
  seating_capacity, fuel_tank_litres, airbags_count, ncap_rating, features
)
select
  v.id, seed.variant_name, seed.fuel_type, seed.transmission, seed.ex_showroom_price, seed.engine_cc,
  seed.max_power_bhp, seed.max_torque_nm, seed.claimed_mileage, seed.real_world_mileage,
  seed.zero_to_hundred_sec, seed.ground_clearance_mm, seed.boot_space_litres,
  seed.seating_capacity, seed.fuel_tank_litres, seed.airbags_count, seed.ncap_rating, seed.features::jsonb
from seed
join public.vehicles v on v.slug = seed.slug
on conflict (vehicle_id, variant_name) do update set
  fuel_type = excluded.fuel_type,
  transmission = excluded.transmission,
  ex_showroom_price = excluded.ex_showroom_price,
  engine_cc = excluded.engine_cc,
  max_power_bhp = excluded.max_power_bhp,
  max_torque_nm = excluded.max_torque_nm,
  claimed_mileage = excluded.claimed_mileage,
  real_world_mileage = excluded.real_world_mileage,
  zero_to_hundred_sec = excluded.zero_to_hundred_sec,
  ground_clearance_mm = excluded.ground_clearance_mm,
  boot_space_litres = excluded.boot_space_litres,
  seating_capacity = excluded.seating_capacity,
  fuel_tank_litres = excluded.fuel_tank_litres,
  airbags_count = excluded.airbags_count,
  ncap_rating = excluded.ncap_rating,
  features = excluded.features;

insert into public.city_tax_rates (city_name, rto_percentage, insurance_percentage)
values
  ('Bengaluru', 14.50, 3.50),
  ('Mumbai', 12.50, 3.20),
  ('Delhi', 10.00, 3.00),
  ('Hyderabad', 13.00, 3.40),
  ('Chennai', 13.50, 3.30)
on conflict (city_name) do update set
  rto_percentage = excluded.rto_percentage,
  insurance_percentage = excluded.insurance_percentage;
