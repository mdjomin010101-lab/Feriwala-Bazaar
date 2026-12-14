import { useState } from 'react';
import { ArrowLeft, Loader2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export default function PasswordScreen() {
  const { t } = useLang();
  const { user } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setError('');
    setSaved(false);
    if (password.length < 6) {
      setError(t('Password must be at least 6 characters.', 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'));
      return;
    }
    if (password !== confirm) {
      setError(t('Passwords do not match.', 'পাসওয়ার্ড মেলেনি।'));
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) setError(err.message);
    else setSaved(true);
    setBusy(false);
  };

  const isPhoneUser = user?.phone;
  const isGoogleUser = user?.app_metadata?.provider === 'google';

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/settings" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('Change password', 'পাসওয়ার্ড পরিবর্তন')}</h1>
      </header>

      <div className="mx-auto max-w-lg space-y-5 px-4 py-5">
        {isGoogleUser && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {t(
              'You signed up with Google, so you do not have a password. Setting one here lets you also log in with a password next time.',
              'আপনি গুগল দিয়ে সাইন আপ করেছেন, তাই কোনো পাসওয়ার্ড নেই। এখানে পাসওয়ার্ড সেট করলে পরেরবার পাসওয়ার্ড দিয়েও লগ ইন করতে পারবেন।'
            )}
          </div>
        )}
        {isPhoneUser && (
          <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {t(
              'You signed up with a phone OTP. Setting a password gives you an extra way to log in.',
              'আপনি ফোন ওটিপি দিয়ে সাইন আপ করেছেন। পাসওয়ার্ড সেট করলে লগ ইনের আরেকটি উপায় পাবেন।'
            )}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('New password', 'নতুন পাসওয়ার্ড')}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{t('Confirm new password', 'নতুন পাসওয়ার্ড নিশ্চিত করুন')}</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>}
        {saved && (
          <p className="flex items-center gap-1.5 text-sm text-green-600">
            <CheckCircle2 className="h-4 w-4" />{t('Password updated.', 'পাসওয়ার্ড হালনাগাদ হয়েছে।')}
          </p>
        )}

        <button
          onClick={save}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 py-3 font-semibold text-white hover:bg-sky-700 active:scale-[0.98] transition disabled:opacity-50"
        >
          {busy && <Loader2 className="h-5 w-5 animate-spin" />}
          {t('Update password', 'পাসওয়ার্ড হালনাগাদ করুন')}
        </button>
      </div>
    </div>
  );
}
