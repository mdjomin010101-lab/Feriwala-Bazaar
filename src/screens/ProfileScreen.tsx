import { useState } from 'react';
import { ArrowLeft, Loader2, ImagePlus, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export default function ProfileScreen() {
  const { t } = useLang();
  const { profile, refreshProfile, user } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [photoUrl, setPhotoUrl] = useState(profile?.photo_url ?? '');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setBusy(true);
    setError('');
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('profile-images').upload(path, file, { upsert: true });
    if (upErr) {
      setError(upErr.message);
      setBusy(false);
      return;
    }
    const { data } = supabase.storage.from('profile-images').getPublicUrl(path);
    setPhotoUrl(`${data.publicUrl}?v=${Date.now()}`);
    setBusy(false);
  };

  const save = async () => {
    setBusy(true);
    setError('');
    setSaved(false);
    const { error: err } = await supabase.from('profiles').update({
      full_name: fullName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      photo_url: photoUrl || null,
    }).eq('id', user!.id);
    if (err) setError(err.message);
    else {
      await refreshProfile();
      setSaved(true);
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/settings" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('Profile', 'প্রোফাইল')}</h1>
      </header>

      <div className="mx-auto max-w-lg space-y-5 px-4 py-5">
        <div className="flex flex-col items-center">
          <label className="relative cursor-pointer">
            {photoUrl ? (
              <img src={photoUrl} alt="" className="h-24 w-24 rounded-full object-cover border-4 border-white shadow" />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-sky-100 border-4 border-white shadow">
                <ImagePlus className="h-8 w-8 text-sky-500" />
              </span>
            )}
            <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-white shadow">
              <ImagePlus className="h-4 w-4" />
            </span>
            <input type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
          </label>
          <p className="mt-2 text-xs text-slate-500">{t('Tap to change photo', 'ছবি পরিবর্তন করতে ট্যাপ করুন')}</p>
        </div>

        {(['full_name', 'phone', 'address'] as const).map((field) => (
          <div key={field}>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {field === 'full_name' ? t('Full name', 'পূর্ণ নাম') : field === 'phone' ? t('Phone number', 'ফোন নম্বর') : t('Address', 'ঠিকানা')}
            </label>
            <input
              value={{ full_name: fullName, phone, address }[field]}
              onChange={(e) => (field === 'full_name' ? setFullName : field === 'phone' ? setPhone : setAddress)(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
        ))}

        {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>}
        {saved && (
          <p className="flex items-center gap-1.5 text-sm text-green-600">
            <CheckCircle2 className="h-4 w-4" />{t('Profile saved.', 'প্রোফাইল সংরক্ষিত হয়েছে।')}
          </p>
        )}

        <button
          onClick={save}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 py-3 font-semibold text-white hover:bg-sky-700 active:scale-[0.98] transition disabled:opacity-50"
        >
          {busy && <Loader2 className="h-5 w-5 animate-spin" />}
          {t('Save changes', 'পরিবর্তন সংরক্ষণ করুন')}
        </button>
      </div>
    </div>
  );
}
