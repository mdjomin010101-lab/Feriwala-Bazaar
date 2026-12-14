import { useEffect, useState } from 'react';
import {
  ArrowLeft, Loader2, ImagePlus, X, Info, CheckCircle2, BadgeCheck,
} from 'lucide-react';
import { supabase, Category, District, Area } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

const NAGAD_NUMBER = '01959300863';
const FEE_TAKA = 50;
const FREE_LIMIT = 5000;
const MAX_PHOTOS = 10;

export default function PostAdScreen() {
  const { t } = useLang();
  const { user, profile } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState<'active' | 'pending' | null>(null);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [txid, setTxid] = useState('');
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);

  useEffect(() => {
    (async () => {
      const [cats, dists] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase.from('districts').select('*').order('sort_order'),
      ]);
      if (cats.data) setCategories(cats.data);
      if (dists.data) setDistricts(dists.data);
    })();
  }, []);

  useEffect(() => {
    if (profile?.phone && !phone) setPhone(profile.phone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const priceNum = Number(price) || 0;
  const isPaid = priceNum >= FREE_LIMIT;

  const pickPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const room = MAX_PHOTOS - photos.length;
    setPhotos((p) => [...p, ...files.slice(0, room).map((f) => ({ file: f, preview: URL.createObjectURL(f) }))]);
    e.target.value = '';
  };

  const removePhoto = (i: number) => {
    setPhotos((p) => p.filter((_, idx) => idx !== i));
  };

  const pickDistrict = async (v: string) => {
    setDistrictId(v);
    setAreaId('');
    if (v) {
      const { data } = await supabase.from('areas').select('*').eq('district_id', Number(v)).order('sort_order');
      setAreas(data ?? []);
    } else setAreas([]);
  };

  const submit = async () => {
    setError('');
    if (!title.trim() || !categoryId || !districtId || !price || photos.length < 1) {
      setError(t('Please fill all fields and add at least 1 photo.', 'সব ঘর পূরণ করুন এবং অন্তত ১টি ছবি যোগ করুন।'));
      return;
    }
    if (isPaid && !txid.trim()) {
      setError(t('Please enter the Nagad Transaction ID for the 50 taka fee.', '৫০ টাকা ফি পাঠানোর পর নগদ ট্রানজেকশন আইডি লিখুন।'));
      return;
    }
    setBusy(true);
    try {
      const imageUrls: string[] = [];
      for (const p of photos) {
        const ext = p.file.name.split('.').pop() || 'jpg';
        const path = `${user!.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('listing-images')
          .upload(path, p.file);
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from('listing-images').getPublicUrl(path);
        imageUrls.push(urlData.publicUrl);
      }

      const { error: insertErr } = await supabase.from('listings').insert({
        title: title.trim(),
        description: description.trim(),
        price: priceNum,
        category_id: Number(categoryId),
        district_id: Number(districtId),
        area_id: areaId ? Number(areaId) : null,
        seller_name: profile?.full_name || 'Seller',
        seller_phone: phone.trim(),
        images: imageUrls,
        payment_txid: isPaid ? txid.trim() : null,
        status: isPaid ? 'pending' : 'active',
      });
      if (insertErr) throw insertErr;
      setSuccess(isPaid ? 'pending' : 'active');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
          <h2 className="text-lg font-bold text-slate-800">
            {success === 'active'
              ? t('Your ad is live!', 'আপনার বিজ্ঞাপন লাইভ হয়েছে!')
              : t('Ad submitted for approval', 'বিজ্ঞাপন অনুমোদনের জন্য জমা হয়েছে')}
          </h2>
          <p className="mt-2 max-w-xs text-sm text-slate-500">
            {success === 'active'
              ? t('Your ad is now visible to buyers.', 'আপনার বিজ্ঞাপন এখন ক্রেতারা দেখতে পাবেন।')
              : t('Our team will check your 50 taka payment and approve your ad soon.', 'আমাদের টিম আপনার ৫০ টাকা পেমেন্ট যাচাই করে শীঘ্রই বিজ্ঞাপনটি অনুমোদন করবে।')}
          </p>
          <a
            href="#/"
            className="mt-6 rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-sky-700 transition"
          >
            {t('Back to home', 'হোমে ফিরে যান')}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('Post an Ad', 'বিজ্ঞাপন দিন')}</h1>
      </header>

      <div className="mx-auto max-w-lg px-4 py-5 space-y-5">
        {/* Photos */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            {t(`Photos (1-${MAX_PHOTOS})`, `ছবি (১-${MAX_PHOTOS})`)}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p, i) => (
              <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 group">
                <img src={p.preview} alt="" className="h-full w-full object-cover" />
                <button
                  onClick={() => removePhoto(i)}
                  className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white hover:bg-red-600 transition"
                  aria-label={t('Remove photo', 'ছবি সরান')}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:border-sky-400 hover:text-sky-500 transition">
                <ImagePlus className="h-6 w-6" />
                <span className="mt-1 text-xs">{t('Add photo', 'ছবি যোগ করুন')}</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={pickPhotos} disabled={uploading} />
              </label>
            )}
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('Ad title', 'বিজ্ঞাপনের শিরোনাম')}</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('e.g. Samsung Galaxy A54, 8/256GB', 'যেমন: স্যামসাং গ্যালাক্সি A54, ৮/২৫৬গিবি')}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('Category', 'ক্যাটাগরি')}</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          >
            <option value="">{t('Select category', 'ক্যাটাগরি বাছাই করুন')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name_en}</option>
            ))}
          </select>
        </div>

        {/* District + area */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('District', 'জেলা')}</label>
            <select
              value={districtId}
              onChange={(e) => pickDistrict(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
            >
              <option value="">{t('Select district', 'জেলা বাছাই')}</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name_en}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('Area', 'এলাকা')}</label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              disabled={!districtId}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400 disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="">{t('Select area', 'এলাকা বাছাই')}</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>{a.name_en}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('Price (taka)', 'মূল্য (টাকা)')}</label>
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            placeholder="5000"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          />
          {priceNum > 0 && priceNum < FREE_LIMIT && (
            <p className="mt-1 flex items-center gap-1 text-xs text-green-600">
              <BadgeCheck className="h-3.5 w-3.5" />
              {t('Free posting — no fee needed.', 'ফ্রি পোস্টিং — কোনো ফি লাগবে না।')}
            </p>
          )}
        </div>

        {/* Payment instructions for paid ads */}
        {isPaid && (
          <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
            <div className="flex items-center gap-2 text-orange-800 font-semibold text-sm">
              <Info className="h-4 w-4" />
              {t(`Posting fee: 50 taka (items from ${FREE_LIMIT.toLocaleString()} taka)`, `পোস্টিং ফি: ৫০ টাকা (${FREE_LIMIT.toLocaleString()} টাকা থেকে)`)}
            </div>
            <ol className="mt-2 list-decimal list-inside space-y-1 text-sm text-orange-900">
              <li>
                {t(
                  `Open Nagad and use "Send Money" to ${NAGAD_NUMBER}.`,
                  `নগদ অ্যাপে গিয়ে "${NAGAD_NUMBER}" নম্বরে "সেন্ড মানি" করুন।`
                )}
              </li>
              <li>
                {t(
                  'Use ONLY Send Money. Do not use "Cash Out" or any other option.',
                  'শুধুমাত্র "সেন্ড মানি" ব্যবহার করুন। "ক্যাশ আউট" বা অন্য কিছু ব্যবহার করবেন না।'
                )}
              </li>
              <li>{t('Copy the Transaction ID from the confirmation SMS.', 'কনফার্মেশন এসএমএস থেকে ট্রানজেকশন আইডি কপি করুন।')}</li>
              <li>{t('Paste it below. Our team verifies it manually.', 'নিচে পেস্ট করুন। আমাদের টিম ম্যানুয়ালি যাচাই করবে।')}</li>
            </ol>
            <input
              value={txid}
              onChange={(e) => setTxid(e.target.value)}
              placeholder={t('Nagad Transaction ID (e.g. 8A2B3C4D5E)', 'নগদ ট্রানজেকশন আইডি (যেমন: 8A2B3C4D5E)')}
              className="mt-3 w-full rounded-xl border border-orange-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
        )}

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('Description', 'বিবরণ')}</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder={t('Condition, how old, accessories, warranty, reason for selling...', 'অবস্থা, কত পুরাতন, এক্সেসরিজ, ওয়ারেন্টি, বিক্রির কারণ...')}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        {/* Phone */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('Your contact number', 'আপনার যোগাযোগ নম্বর')}</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            placeholder="01XXXXXXXXX"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>
        )}

        <button
          onClick={submit}
          disabled={busy || uploading}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-500 py-3.5 font-semibold text-white shadow hover:bg-orange-600 active:scale-[0.98] transition disabled:opacity-50"
        >
          {busy && <Loader2 className="h-5 w-5 animate-spin" />}
          {isPaid
            ? t('Submit ad (50 taka fee)', 'বিজ্ঞাপন জমা দিন (৫০ টাকা ফি)')
            : t('Post ad for free', 'ফ্রিতে বিজ্ঞাপন দিন')}
        </button>
      </div>
    </div>
  );
}
