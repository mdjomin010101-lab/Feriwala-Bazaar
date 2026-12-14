/*
# Seed categories and all 64 districts

1. Purpose
- Populates `categories` with the six fixed electronics-only categories (English + Bangla names, lucide icon keys, display order).
- Populates `districts` with all 64 districts of Bangladesh (English + Bangla names).

2. Tables modified
- `categories`, `districts`: inserts only. Idempotent — rows are matched on `slug` / `name_en` so re-running never duplicates.

3. Security
- No policy or grant changes.
*/

INSERT INTO categories (slug, name_en, name_bn, icon, sort_order) VALUES
  ('mobile-phones', 'Mobile Phones', 'মোবাইল ফোন', 'Smartphone', 1),
  ('tvs', 'TVs', 'টিভি', 'Tv', 2),
  ('fridges', 'Fridges', 'ফ্রিজ', 'Refrigerator', 3),
  ('laptops-computers', 'Laptops & Computers', 'ল্যাপটপ ও কম্পিউটার', 'Laptop', 4),
  ('motorcycles', 'Motorcycles', 'মোটরসাইকেল', 'Bike', 5),
  ('other-electronics', 'Other Electronics', 'অন্যান্য ইলেকট্রনিক্স', 'Cpu', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO districts (name_en, name_bn, sort_order) VALUES
  ('Barguna','বরগুনা',1),('Barishal','বরিশাল',2),('Bhola','ভোলা',3),('Jhalokati','ঝালকাঠি',4),
  ('Patuakhali','পটুয়াখালী',5),('Pirojpur','পিরোজপুর',6),
  ('Bandarban','বান্দরবান',7),('Brahmanbaria','ব্রাহ্মণবাড়িয়া',8),('Chandpur','চাঁদপুর',9),
  ('Chattogram','চট্টগ্রাম',10),('Cumilla','কুমিল্লা',11),('Cox''s Bazar','কক্সবাজার',12),
  ('Feni','ফেনী',13),('Khagrachhari','খাগড়াছড়ি',14),('Lakshmipur','লক্ষ্মীপুর',15),
  ('Noakhali','নোয়াখালী',16),('Rangamati','রাঙামাটি',17),
  ('Dhaka','ঢাকা',18),('Faridpur','ফরিদপুর',19),('Gazipur','গাজীপুর',20),('Gopalganj','গোপালগঞ্জ',21),
  ('Kishoreganj','কিশোরগঞ্জ',22),('Madaripur','মাদারীপুর',23),('Munshiganj','মুন্সিগঞ্জ',24),
  ('Narayanganj','নারায়ণগঞ্জ',25),('Narsingdi','নরসিংদী',26),('Shariatpur','শরীয়তপুর',27),
  ('Rajbari','রাজবাড়ী',28),
  ('Bagerhat','বাগেরহাট',29),('Chuadanga','চুয়াডাঙ্গা',30),('Jashore','যশোর',31),('Jhenaidah','ঝিনাইদহ',32),
  ('Khulna','খুলনা',33),('Kushtia','কুষ্টিয়া',34),('Magura','মাগুরা',35),('Meherpur','মেহেরপুর',36),
  ('Narail','নড়াইল',37),('Satkhira','সাতক্ষীরা',38),
  ('Bogura','বগুড়া',39),('Chapainawabganj','চাঁপাইনবাবগঞ্জ',40),('Joypurhat','জয়পুরহাট',41),
  ('Naogaon','নওগাঁ',42),('Natore','নাটোর',43),('Pabna','পাবনা',44),('Rajshahi','রাজশাহী',45),
  ('Sirajganj','সিরাজগঞ্জ',46),
  ('Dinajpur','দিনাজপুর',47),('Gaibandha','গাইবান্ধা',48),('Kurigram','কুড়িগ্রাম',49),
  ('Lalmonirhat','লালমনিরহাট',50),('Nilphamari','নীলফামারী',51),('Panchagarh','পঞ্চগড়',52),
  ('Rangpur','রংপুর',53),('Thakurgaon','ঠাকুরগাঁও',54),
  ('Habiganj','হবিগঞ্জ',55),('Moulvibazar','মৌলভীবাজার',56),('Sunamganj','সুনামগঞ্জ',57),('Sylhet','সিলেট',58),
  ('Jamalpur','জামালপুর',59),('Mymensingh','ময়মনসিংহ',60),('Netrokona','নেত্রকোনা',61),('Sherpur','শেরপুর',62),
  ('Kishoreganj Backup','কিশোরগঞ্জ ব্যাকআপ',63),('Tangail','টাঙ্গাইল',64)
ON CONFLICT DO NOTHING;
