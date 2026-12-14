import { useEffect, useState } from 'react';
import { LanguageProvider, useLang } from '@/lib/i18n';
import { AuthProvider, useAuth } from '@/lib/auth';
import InstallBanner from '@/components/InstallBanner';
import HomeScreen from '@/screens/HomeScreen';
import CategoryScreen from '@/screens/CategoryScreen';
import ListingDetailScreen from '@/screens/ListingDetailScreen';
import PostAdScreen from '@/screens/PostAdScreen';
import AuthScreen from '@/screens/AuthScreen';
import ChatScreen from '@/screens/ChatScreen';
import ChatsListScreen from '@/screens/ChatsListScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import ProfileScreen from '@/screens/ProfileScreen';
import PasswordScreen from '@/screens/PasswordScreen';
import MyAdsScreen, { HistoryScreen } from '@/screens/MyAdsScreen';
import AdminScreen from '@/screens/AdminScreen';
import { UserCircle2, Plus, Settings, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Route {
  name: 'home' | 'category' | 'listing' | 'post' | 'chat' | 'chats' | 'settings' | 'settings-profile' | 'settings-password' | 'my-ads' | 'history' | 'admin';
  slug?: string;
}

function useHashRoute(): Route {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const segments = (hash.replace(/^#/, '') || '/').split('/').filter(Boolean);
  const map: Record<string, Route['name']> = {
    category: 'category', listing: 'listing', post: 'post', chat: 'chat', chats: 'chats',
    settings: 'settings', 'settings-profile': 'settings-profile', 'settings-password': 'settings-password',
    'my-ads': 'my-ads', history: 'history', admin: 'admin',
  };
  const name = map[segments[0] ?? ''];
  if (name === 'category' || name === 'listing' || name === 'chat') return { name, slug: segments[1] };
  if (name) return { name };
  return { name: 'home' };
}

function HomeTools({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useLang();
  const { user, profile } = useAuth();

  return (
    <div className="flex items-center gap-1.5">
      {user && (
        <>
          <a
            href="#/chats"
            aria-label={t('Chats', 'চ্যাট')}
            className="rounded-xl p-2 hover:bg-white/15 active:scale-95 transition"
          >
            <MessageCircle className="h-5 w-5" />
          </a>
          {profile?.is_admin && (
            <a
              href="#/admin"
              aria-label={t('Admin panel', 'অ্যাডমিন প্যানেল')}
              className="rounded-xl p-2 hover:bg-white/15 active:scale-95 transition"
            >
              <ShieldCheck className="h-5 w-5" />
            </a>
          )}
        </>
      )}
      <button
        onClick={onOpenSettings}
        aria-label={t('Settings', 'সেটিংস')}
        className="rounded-xl p-2 hover:bg-white/15 active:scale-95 transition"
      >
        {user ? <Settings className="h-5 w-5" /> : <UserCircle2 className="h-6 w-6" />}
      </button>
    </div>
  );
}

function SettingsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLang();
  const { user } = useAuth();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <aside
        className="absolute left-0 top-0 h-full w-72 bg-white shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-slate-800 px-4 py-4 text-white">
          <h2 className="font-semibold">{t('Settings', 'সেটিংস')}</h2>
          <button onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {user ? (
            <>
              <a href="#/settings" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-800 hover:bg-sky-50 transition">
                <Settings className="h-5 w-5 text-sky-600" />{t('Settings', 'সেটিংস')}
              </a>
              <a href="#/my-ads" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-800 hover:bg-sky-50 transition">
                <Tag className="h-5 w-5 text-sky-600" />{t('My ads', 'আমার বিজ্ঞাপন')}
              </a>
              <a href="#/chats" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-800 hover:bg-sky-50 transition">
                <MessageCircle className="h-5 w-5 text-sky-600" />{t('My chats', 'আমার চ্যাট')}
              </a>
              <button
                onClick={() => { supabase.auth.signOut(); onClose(); }}
                className="mt-2 w-full rounded-xl bg-slate-100 px-3 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 transition"
              >
                {t('Sign out', 'সাইন আউট')}
              </button>
            </>
          ) : (
            <a href="#/auth" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-sky-700 hover:bg-sky-50 transition">
              <UserCircle2 className="h-5 w-5" />{t('Sign in', 'সাইন ইন')}
            </a>
          )}
        </nav>
      </aside>
    </div>
  );
}

function Tag({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
    </svg>
  );
}

function FloatingPostButton() {
  const { t } = useLang();
  return (
    <a
      href="#/post"
      aria-label={t('Post an ad', 'বিজ্ঞাপন দিন')}
      className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full bg-orange-500 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl hover:bg-orange-600 active:scale-95 transition"
    >
      <Plus className="h-5 w-5" />
      <span className="hidden sm:inline">{t('Post Ad', 'বিজ্ঞাপন দিন')}</span>
    </a>
  );
}

function Routes({ onOpenSettings }: { onOpenSettings: () => void }) {
  const route = useHashRoute();
  switch (route.name) {
    case 'category': return <CategoryScreen slug={route.slug!} />;
    case 'listing': return <ListingDetailScreen id={route.slug!} />;
    case 'post': return <PostAdScreen />;
    case 'chat': return <ChatScreen roomId={route.slug!} />;
    case 'chats': return <ChatsListScreen />;
    case 'settings': return <SettingsScreen />;
    case 'settings-profile': return <ProfileScreen />;
    case 'settings-password': return <PasswordScreen />;
    case 'my-ads': return <MyAdsScreen />;
    case 'history': return <HistoryScreen />;
    case 'admin': return <AdminScreen />;
    default: return <HomeScreen onOpenSettings={onOpenSettings} />;
  }
}

function Shell() {
  const route = useHashRoute();
  const { session, loading } = useAuth();
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
      </div>
    );
  }

  if (window.location.hash === '#/auth') {
    return <AuthScreen />;
  }

  if (route.name === 'post' && !session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      <Routes onOpenSettings={() => setSettingsOpen(true)} />
      {route.name !== 'post' && <FloatingPostButton />}
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <InstallBanner />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </LanguageProvider>
  );
}
