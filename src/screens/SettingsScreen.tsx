import { ArrowLeft, UserCircle2, KeyRound, Globe, History, Tag, ChevronRight } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export default function SettingsScreen() {
  const { t, lang, setLang } = useLang();
  const { profile } = useAuth();

  const items = [
    { href: '#/settings/profile', icon: UserCircle2, label: t('Profile', 'প্রোফাইল') },
    { href: '#/settings/password', icon: KeyRound, label: t('Change password', 'পাসওয়ার্ড পরিবর্তন') },
    { href: '#/history', icon: History, label: t('History', 'ইতিহাস') },
    { href: '#/my-ads', icon: Tag, label: t('My ads', 'আমার বিজ্ঞাপন') },
  ];

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('Settings', 'সেটিংস')}</h1>
      </header>

      <div className="mx-auto max-w-lg px-4 py-4">
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
          {profile?.photo_url ? (
            <img src={profile.photo_url} alt="" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sky-100 text-sky-600">
              <UserCircle2 className="h-8 w-8" />
            </span>
          )}
          <div>
            <p className="font-semibold text-slate-800">{profile?.full_name || t('Feriwala user', 'ফেরিওয়ালা ব্যবহারকারী')}</p>
            <p className="text-xs text-slate-500">{profile?.phone || ''}</p>
          </div>
        </div>

        <nav className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {items.map(({ href, icon: Icon, label }) => (
            <a key={href} href={href} className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 hover:bg-sky-50 active:bg-sky-100 transition">
              <Icon className="h-5 w-5 text-sky-600" />
              <span className="flex-1 text-sm font-medium text-slate-800">{label}</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </a>
          ))}
          <div className="flex items-center gap-3 px-4 py-4">
            <Globe className="h-5 w-5 text-sky-600" />
            <span className="flex-1 text-sm font-medium text-slate-800">{t('Language', 'ভাষা')}</span>
            <div className="flex items-center rounded-full bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                onClick={() => setLang('en')}
                className={`rounded-full px-3 py-1.5 transition ${lang === 'en' ? 'bg-sky-600 text-white' : 'text-slate-600'}`}
              >
                English
              </button>
              <button
                onClick={() => setLang('bn')}
                className={`rounded-full px-3 py-1.5 transition ${lang === 'bn' ? 'bg-sky-600 text-white' : 'text-slate-600'}`}
              >
                বাংলা
              </button>
            </div>
          </div>
        </nav>
      </div>
    </div>
  );
}
