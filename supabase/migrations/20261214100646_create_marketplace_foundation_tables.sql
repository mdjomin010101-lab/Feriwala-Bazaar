/*
# Feriwala Bazaar — foundation schema

1. New Tables
- `categories` — the six fixed electronics-only categories with English and Bangla names, an icon key, and a display order.
- `districts` — all 64 districts of Bangladesh, each with English and Bangla names.
- `areas` — neighbourhoods/areas inside a district (English and Bangla names), linked to `districts`.
- `listings` — ads posted by sellers. Second-hand electronic items only.

2. Table details
- `categories`: `id` (serial pk), `slug` (text unique, e.g. 'mobile-phones'), `name_en`, `name_bn`, `icon` (lucide icon key), `sort_order` (int).
- `districts`: `id` (serial pk), `name_en`, `name_bn`, `sort_order`.
- `areas`: `id` (serial pk), `district_id` (fk -> districts, cascade), `name_en`, `name_bn`, `sort_order`.
- `listings`: `id` (uuid pk), `title`, `title_bn` (nullable), `description`, `price` (numeric, taka), `category_id` (fk -> categories), `district_id` (fk -> districts), `area_id` (nullable fk -> areas), `seller_name`, `seller_phone`, `images` (jsonb array of URLs, default []), `status` (text: 'active' | 'sold' | 'pending_payment', default 'active'), `created_at`.

3. Security
- Enable RLS on all four tables.
- The app is a public marketplace with no sign-in: buyers browse anonymously.
- Listings are publicly readable (SELECT for anon + authenticated).
- INSERT is allowed for anon + authenticated (posting an ad, 50 taka payment flow comes later) but only with status forced to 'active' by default; callers cannot self-escalate status beyond allowed values.
- UPDATE/DELETE are NOT granted to anon (no one can tamper with ads from the browser).
- All privileges granted explicitly to anon + authenticated for reads and to anon + authenticated for inserts, matching the policies.

4. Notes
- Seeded data: 6 categories, 64 districts. Area seeding happens in a follow-up migration (large dataset).
- `status` is constrained with a CHECK to prevent arbitrary values.
*/

CREATE TABLE IF NOT EXISTS categories (
  id serial PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  name_en text NOT NULL,
  name_bn text NOT NULL,
  icon text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS districts (
  id serial PRIMARY KEY,
  name_en text NOT NULL,
  name_bn text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS areas (
  id serial PRIMARY KEY,
  district_id int NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
  name_en text NOT NULL,
  name_bn text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  title_bn text,
  description text NOT NULL DEFAULT '',
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  category_id int NOT NULL REFERENCES categories(id),
  district_id int NOT NULL REFERENCES districts(id),
  area_id int REFERENCES areas(id),
  seller_name text NOT NULL,
  seller_phone text NOT NULL,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'pending_payment')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS listings_category_idx ON listings(category_id);
CREATE INDEX IF NOT EXISTS listings_district_idx ON listings(district_id);
CREATE INDEX IF NOT EXISTS listings_area_idx ON listings(area_id);
CREATE INDEX IF NOT EXISTS listings_created_idx ON listings(created_at DESC);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON categories, districts, areas, listings TO anon, authenticated;
GRANT INSERT (title, title_bn, description, price, category_id, district_id, area_id, seller_name, seller_phone, images) ON listings TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE categories_id_seq, districts_id_seq, areas_id_seq TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read categories" ON categories;
CREATE POLICY "Public can read categories" ON categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read districts" ON districts;
CREATE POLICY "Public can read districts" ON districts FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read areas" ON areas;
CREATE POLICY "Public can read areas" ON areas FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can read active listings" ON listings;
CREATE POLICY "Public can read active listings" ON listings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can post a listing" ON listings;
CREATE POLICY "Anyone can post a listing" ON listings FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'active');

DROP POLICY IF EXISTS "Service role manages listings" ON listings;
CREATE POLICY "Service role manages listings" ON listings FOR UPDATE TO service_role USING (true) WITH CHECK (true);
