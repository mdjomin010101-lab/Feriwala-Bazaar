import { useEffect, useState } from 'react';
import {
  Smartphone, Tv, Refrigerator, Laptop, Bike, Cpu, Menu, X, MapPin, Search,
  Loader2, PackageOpen,
} from 'lucide-react';
import { supabase, Category, District, Area, Listing } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { Settings as SettingsIcon, UserCircle2 } from 'lucide-react';
import { Globe } from 'lucide-react';

const ICONS: Record<string, typeof Smartphone> = {
  Smartphone, Tv, Refrigerator, Laptop, Bike, Cpu,
};

const CATEGORY_COLORS = [
  'from-sky-500 to-sky-700',
  'from-red-500 to-red-700',
  'from-cyan-500 to-cyan-700',
  'from-amber-500 to-amber-700',
  'from-green-500 to-green-700',
  'from-slate-500 to-slate-700',
];

interface Props {
  onOpenListing?: (l: Listing) => void;
  onOpenSettings?: () => void;
}

export default function HomeScreen({ onOpenListing, onOpenSettings }: Props) {
  const { lang, t, setLang } = useLang();
  const { user, profile, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [districtId, setDistrictId] = useState<number | ''>('');
  const [areaId, setAreaId] = useState<number | ''>('');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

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
    (async () => {
      setListings([]);
      setLoading(true);
      let q = supabase
        .from('listings')
        .select('*, categories(name_en, name_bn), districts(name_en, name_bn), areas(name_en, name_bn)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(24);
      if (districtId) q = q.eq('district_id', districtId);
      if (areaId) q = q.eq('area_id', areaId);
      if (query.trim()) {
        q = q.ilike('title', `%${query.trim()}%`);
      }
      const { data } = await q;
      setListings(data ?? []);
      setLoading(false);
    })();
  }, [districtId, areaId, query]);

  const openArea = async (dId: number) => {
    setDistrictId(dId);
    setAreaId('');
    const { data } = await supabase
      .from('areas')
      .select('*')
      .eq('district_id', dId)
      .order('sort_order');
    setAreas(data ?? []);
  };

  const price = (n: number) => `৳ ${n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD')}`;

  return (
    <div className="pb-16">
      {/* Top bar with side category icon */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-sky-700 to-sky-600 text-white shadow-lg">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => setMenuOpen(true)}
            aria-label={t('Open categories', 'ক্যাটাগরি দেখুন')}
            className="rounded-xl p-2 hover:bg-white/15 active:scale-95 transition"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search e.g. Samsung phone, LED TV', 'খুঁজুন যেমন: স্যামসাং ফোন, এলইডি টিভি')}
              className="w-full rounded-full bg-white py-2 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>
          {!authLoading && (user ? (
            <button
              onClick={() => onOpenSettings?.()}
              aria-label={t('Settings', 'সেটিংস')}
              title={profile?.full_name || t('Settings', 'সেটিংস')}
              className="rounded-xl p-2 hover:bg-white/15 active:scale-95 transition"
            >
              <SettingsIcon className="h-5 w-5" />
            </button>
          ) : (
            <a
              href="#/auth"
              aria-label={t('Sign in', 'সাইন ইন')}
              title={t('Sign in', 'সাইন ইন')}
              className="rounded-xl p-2 hover:bg-white/15 active:scale-95 transition"
            >
              <UserCircle2 className="h-6 w-6" />
            </a>
          ))}
        </div>
      </header>

      {/* Category drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50" onClick={() => setMenuOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <aside
            className="absolute left-0 top-0 h-full w-72 bg-white shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-sky-700 px-4 py-4 text-white">
              <h2 className="font-semibold">{t('Categories', 'ক্যাটাগরি')}</h2>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-full bg-white/15 p-0.5 text-xs font-semibold">
                  <Globe className="ml-1.5 h-3.5 w-3.5" />
                  <button
                    onClick={() => setLang('en')}
                    className={`rounded-full px-2.5 py-1 transition ${lang === 'en' ? 'bg-white text-sky-800' : 'text-white'}`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setLang('bn')}
                    className={`rounded-full px-2.5 py-1 transition ${lang === 'bn' ? 'bg-white text-sky-800' : 'text-white'}`}
                  >
                    বাং
                  </button>
                </div>
                <button onClick={() => setMenuOpen(false)} aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <nav className="flex-1 overflow-y-auto">
              {categories.map((c, i) => {
                const Icon = ICONS[c.icon] ?? Cpu;
                return (
                  <a
                    key={c.id}
                    href={`#/category/${c.slug}`}
                    className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 hover:bg-sky-50 active:bg-sky-100 transition"
                  >
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${CATEGORY_COLORS[i % CATEGORY_COLORS.length]} text-white`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-sm font-medium text-slate-800">
                      {lang === 'bn' ? c.name_bn : c.name_en}
                    </span>
                  </a>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Hero strip */}
      <section className="bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 px-4 py-6 text-white">
        <h1 className="text-xl font-bold leading-snug">
          {t('Feriwala Bazaar', 'ফেরিওয়ালা বাজার')}
        </h1>
        <p className="mt-1 text-sm opacity-95">
          {t(
            'Buy and sell second-hand items from local sellers. Post your listing for just 50 taka.',
            'লোকাল সেলারদের থেকে পুরাতন জিনিস কিনুন ও বিক্রি করুন। মাত্র ৫০ টাকায় বিজ্ঞাপন দিন।'
          )}
        </p>
      </section>

      {/* Location filters */}
      <section className="px-4 py-4 bg-white border-b border-slate-100">
        <div className="flex items-center gap-2 mb-2 text-slate-700">
          <MapPin className="h-4 w-4 text-sky-600" />
          <span className="text-sm font-semibold">{t('Filter by location', 'এলাকা অনুযায়ী খুঁজুন')}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={districtId}
            onChange={(e) => {
              const v = e.target.value;
              if (v) openArea(Number(v)); else { setDistrictId(''); setAreaId(''); setAreas([]); }
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
          >
            <option value="">{t('All districts', 'সব জেলা')}</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>{lang === 'bn' ? d.name_bn : d.name_en}</option>
            ))}
          </select>
          <select
            value={areaId}
            onChange={(e) => setAreaId(e.target.value ? Number(e.target.value) : '')}
            disabled={!districtId}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-sky-400 disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">{t('All areas', 'সব এলাকা')}</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>{lang === 'bn' ? a.name_bn : a.name_en}</option>
            ))}
          </select>
        </div>
      </section>

      {/* Listings */}
      <section className="px-4 py-5">
        <h2 className="mb-3 text-base font-semibold text-slate-800">
          {query.trim()
            ? t(`Results for "${query.trim()}"`, `"${query.trim()}" এর ফলাফল`)
            : t('Latest ads', 'সাম্প্রতিক বিজ্ঞাপন')}
        </h2>
        {loading ? (
          <div className="flex justify-center py-12 text-sky-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : listings.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-slate-400">
            <PackageOpen className="h-12 w-12 mb-3" />
            <p className="text-sm">{t('No ads found', 'কোনো বিজ্ঞাপন পাওয়া যায়নি')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {listings.map((l) => (
              <button
                key={l.id}
                onClick={() => onOpenListing?.(l)}
                className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-hidden text-left hover:shadow-md active:scale-[0.98] transition"
              >
                <div className="aspect-video bg-slate-100 flex items-center justify-center">
                  {l.images?.[0] ? (
                    <img src={l.images[0]} alt={l.title} className="h-full w-full object-cover" />
                  ) : (
                    <PackageOpen className="h-8 w-8 text-slate-300" />
                  )}
                </div>
                <div className="p-3">
                  <p className="line-clamp-1 text-sm font-semibold text-slate-800">{l.title}</p>
                  <p className="mt-0.5 text-sm font-bold text-orange-600">{price(l.price)}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                    {[l.areas?.[lang === 'bn' ? 'name_bn' : 'name_en'], l.districts?.[lang === 'bn' ? 'name_bn' : 'name_en']].filter(Boolean).join(', ')}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
