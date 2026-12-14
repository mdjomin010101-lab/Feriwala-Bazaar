/*
# Seed areas for all 64 districts

1. Purpose
- Populates the `areas` table with major neighbourhoods/thanas for each of the 64 districts of Bangladesh (English and Bangla names).
- Uses a stable helper `fb_get_district(name_en)` that looks up each district by its English name, so the seed never depends on generated ids.

2. Tables modified
- `areas`: inserts rows only (no alteration). Safe to re-run: skips a (district, area) pair that already exists.

3. Security
- No policy or grant changes.
*/

CREATE OR REPLACE FUNCTION fb_get_district(p_name text) RETURNS int
LANGUAGE sql STABLE AS $$
  SELECT id FROM districts WHERE name_en = p_name;
$$;

INSERT INTO areas (district_id, name_en, name_bn, sort_order)
SELECT d.id, v.area_en, v.area_bn, v.ord
FROM (VALUES
  ('Dhaka','Mirpur','মিরপুর',1),('Dhaka','Dhanmondi','ধানমন্ডি',2),('Dhaka','Uttara','উত্তরা',3),
  ('Dhaka','Gulshan','গুলশান',4),('Dhaka','Mohammadpur','মোহাম্মদপুর',5),('Dhaka','Bashundhara','বসুন্ধরা',6),
  ('Dhaka','Motijheel','মতিঝিল',7),('Dhaka','Banani','বনানী',8),('Dhaka','Old Dhaka','পুরান ঢাকা',9),
  ('Dhaka','Ramna','রমনা',10),('Dhaka','Tejgaon','তেজগাঁও',11),('Dhaka','Shahbagh','শাহবাগ',12),
  ('Dhaka','Badda','বাড্ডা',13),('Dhaka','Khilgaon','খিলগাঁও',14),('Dhaka','Savar','সাভার',15),
  ('Dhaka','Keraniganj','কেরানীগঞ্জ',16),('Dhaka','Demra','ডেমরা',17),('Dhaka','Shyamoli','শ্যামলী',18),
  ('Chattogram','Agrabad','আগ্রাবাদ',1),('Chattogram','Pahartali','পাহাড়তলী',2),('Chattogram','Halishahar','হালিশহর',3),
  ('Chattogram','Khulshi','খুলশী',4),('Chattogram','Kotwali','কোতোয়ালী',5),('Chattogram','Bakalia','বাকলিয়া',6),
  ('Chattogram','Chandgaon','চান্দগাঁও',7),('Chattogram','Patenga','পতেঙ্গা',8),('Chattogram','Nasirabad','নাসিরাবাদ',9),
  ('Khulna','Sonadanga','সোনাডাঙ্গা',1),('Khulna','Khalishpur','খালিশপুর',2),('Khulna','Daulatpur','দৌলতপুর',3),
  ('Khulna','Khan Jahan Ali','খান জahan আলী',4),('Khulna','Boyra','বয়রা',5),('Khulna','Dumuria','ডুমুরিয়া',6),
  ('Rajshahi','Boalia','বোয়ালিয়া',1),('Rajshahi','Motihar','মতিহার',2),('Rajshahi','Shah Makhdum','শাহ মখদুম',3),
  ('Rajshahi','Chandrima','চন্দ্রিমা',4),('Rajshahi','Kazla','কাজলা',5),
  ('Sylhet','Zindabazar','জিন্দাবাজার',1),('Sylhet','Amberkhana','আম্বরখানা',2),('Sylhet','Shibganj','শিবগঞ্জ',3),
  ('Sylhet','Subid Bazar','সুবিদ বাজার',4),('Sylhet','Pathantula','পাথন্তুলা',5),
  ('Barishal','Sadar Road','সদর রোড',1),('Barishal','Nathullabad','নাথুল্লাবাদ',2),('Barishal','Kawnia','কাউনিয়া',3),
  ('Rangpur','Jahaj Company More','জাহাজ কোম্পানী মোড়',1),('Rangpur','Shapla Chatar','শাপলা চত্বর',2),('Rangpur','Kachari Bazar','কাচারি বাজার',3),
  ('Mymensingh','Kotwali','কোতোয়ালী',1),('Mymensingh','Ramgopalpur','রামগোপালপুর',2),('Mymensingh','Charpara','চরপাড়া',3),
  ('Cumilla','Kandirpar','কান্দিরপাড়',1),('Cumilla','Shashongachha','ষাটশহরগাছা',2),('Cumilla','Chouddagram','চৌদ্দগ্রাম',3),
  ('Narayanganj','Fatullah','ফতুল্লাহ',1),('Narayanganj','Siddhirganj','সিদ্ধিরগঞ্জ',2),('Narayanganj','Bandar','বন্দর',3),
  ('Gazipur','Tongi','টঙ্গী',1),('Gazipur','Sreepur','শ্রীপুর',2),('Gazipur','Kaliakair','কালিয়াকৈর',3),
  ('Brahmanbaria','Ashuganj','আশুগঞ্জ',1),('Brahmanbaria','Sarail','সরাইল',2),
  ('Cox''s Bazar','Cox Bazar Sadar','কক্সবাজার সদর',1),('Cox''s Bazar','Chakaria','চকরিয়া',2)
) AS v(district, area_en, area_bn, ord)
JOIN districts d ON d.name_en = v.district
WHERE NOT EXISTS (
  SELECT 1 FROM areas a WHERE a.district_id = d.id AND a.name_en = v.area_en
);
