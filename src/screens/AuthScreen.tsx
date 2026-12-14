import { useState } from 'react';
import { Phone, Loader2, ArrowLeft, MessageSquareLock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';

export default function AuthScreen() {
  const { t } = useLang();
  const [mode, setMode] = useState<'choose' | 'phone' | 'otp'>('choose');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const normalized = phone.replace(/\D/g, '');
  const bdPhone = normalized.startsWith('880')
    ? normalized
    : `880${normalized.replace(/^0+/, '')}`;

  const googleSignIn = async () => {
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const sendOtp = async () => {
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOtp({ phone: bdPhone });
    if (err) setError(err.message);
    else setMode('otp');
    setBusy(false);
  };

  const verifyOtp = async () => {
    setBusy(true);
    setError('');
    const { error: err } = await supabase.auth.verifyOtp({
      phone: bdPhone,
      token: otp,
      type: 'sms',
    });
    if (err) setError(err.message);
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white flex items-center gap-3">
        <button
          onClick={() => (mode === 'otp' ? setMode('phone') : setMode('choose'))}
          aria-label={t('Back', 'ফিরে যান')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="font-semibold">{t('Sign in', 'সাইন ইন')}</h1>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        {mode === 'choose' && (
          <div className="w-full max-w-sm space-y-4">
            <h2 className="text-center text-lg font-bold text-slate-800">
              {t('Welcome to Feriwala Bazaar', 'ফেরিওয়ালা বাজারে স্বাগতম')}
            </h2>
            <p className="text-center text-sm text-slate-500">
              {t('Choose how you want to continue', 'আপনি কীভাবে চালিয়ে যেতে চান তা বেছে নিন')}
            </p>
            <button
              onClick={googleSignIn}
              disabled={busy}
              className="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white py-3 font-medium text-slate-700 shadow-sm hover:bg-slate-50 active:scale-[0.98] transition disabled:opacity-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M24 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57C21.36 18.53 24 15.74 24 12.25z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.57-2.77c-1.02.68-2.33 1.09-4.37 1.09-3.36 0-6.21-2.27-7.23-5.33H1.09v2.86A11.99 11.99 0 0 0 12 24z"/>
                <path fill="#FBBC05" d="M4.77 14.08a7.2 7.2 0 0 1 0-4.16V7.06H1.09a12 12 0 0 0 0 10.88l3.68-2.86z"/>
                <path fill="#EA4335" d="M12 4.59c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.45 1.24 14.97 0 12 0 7.7 0 3.99 2.47 1.09 7.06l3.68 2.86C5.79 6.86 8.64 4.59 12 4.59z"/>
              </svg>
              {t('Continue with Google', 'গুগল দিয়ে চালিয়ে যান')}
            </button>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex-1 border-t border-slate-200" />{t('or', 'অথবা')}<span className="flex-1 border-t border-slate-200" />
            </div>
            <button
              onClick={() => setMode('phone')}
              className="w-full flex items-center justify-center gap-3 rounded-xl bg-sky-600 py-3 font-medium text-white shadow hover:bg-sky-700 active:scale-[0.98] transition"
            >
              <Phone className="h-5 w-5" />
              {t('Continue with phone (OTP)', 'ফোন দিয়ে চালিয়ে যান (ওটিপি)')}
            </button>
          </div>
        )}

        {mode === 'phone' && (
          <div className="w-full max-w-sm space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              {t('Phone number', 'ফোন নম্বর')}
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              inputMode="tel"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              onClick={sendOtp}
              disabled={busy || normalized.length < 10}
              className="w-full rounded-xl bg-sky-600 py-3 font-medium text-white hover:bg-sky-700 active:scale-[0.98] transition disabled:opacity-50 flex justify-center"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : t('Send code', 'কোড পাঠান')}
            </button>
            <p className="text-xs text-slate-500 text-center">
              {t('We will send a 6-digit code by SMS.', 'আমরা এসএমএস-এ ৬ সংখ্যার কোড পাঠাব।')}
            </p>
          </div>
        )}

        {mode === 'otp' && (
          <div className="w-full max-w-sm space-y-4">
            <div className="flex items-center gap-2 text-slate-700">
              <MessageSquareLock className="h-5 w-5 text-sky-600" />
              <p className="text-sm">{t(`Code sent to ${bdPhone}`, `কোড পাঠানো হয়েছে ${bdPhone}`)}</p>
            </div>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="______"
              inputMode="numeric"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-2xl tracking-[0.5em] text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              onClick={verifyOtp}
              disabled={busy || otp.length !== 6}
              className="w-full rounded-xl bg-sky-600 py-3 font-medium text-white hover:bg-sky-700 active:scale-[0.98] transition disabled:opacity-50 flex justify-center"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : t('Verify', 'যাচাই করুন')}
            </button>
          </div>
        )}

        {error && (
          <p className="mt-4 max-w-sm text-sm text-red-600 text-center">{error}</p>
        )}
      </div>
    </div>
  );
}
