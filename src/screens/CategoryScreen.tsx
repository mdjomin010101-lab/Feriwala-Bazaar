import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, PackageOpen, Globe } from 'lucide-react';
import { supabase, Category, Listing } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';

const CATEGORY_COLORS: Record<number, string> = {
  1: 'from-sky-500 to-sky-700',
  2: 'from-red-500 to-red-700',
  3: 'from-cyan-500 to-cyan-700',
  4: 'from-amber-500 to-amber-700',
  5: 'from-green-500 to-green-700',
  6: 'from-slate-500 to-slate-700',
};

export default function CategoryScreen({ slug }: { slug: string }) {
  const { lang, t, setLang } = useLang();
  const [category, setCategory] = useState<Category | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: cat } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();
      setCategory(cat ?? null);
      if (cat) {
        const { data } = await supabase
          .from('listings')
          .select('*, categories(name_en, name_bn), districts(name_en, name_bn), areas(name_en, name_bn)')
          .eq('category_id', cat.id)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(48);
        setListings(data ?? []);
      } else {
        setListings([]);
      }
      setLoading(false);
    })();
  }, [slug]);

  const color = category ? (CATEGORY_COLORS[category.sort_order] ?? 'from-sky-500 to-sky-700') : '';
  const price = (n: number) => `৳ ${n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD')}`;

  return (
    <div className="pb-16">
      <header className={`sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r px-4 py-3 text-white shadow-lg ${color}`}>
        <a href="#/" className="rounded-xl p-2 hover:bg-white/15 transition" aria-label={t('Back', 'ফিরে যান')}>
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="text-base font-semibold">
          {category ? (lang === 'bn' ? category.name_bn : category.name_en) : t('Category', 'ক্যাটাগরি')}
        </h1>
        <div className="ml-auto flex items-center gap-1 rounded-full bg-white/15 p-0.5 text-xs font-semibold">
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
      </header>

      <div className="px-4 py-5">
        {loading ? (
          <div className="flex justify-center py-16 text-sky-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : listings.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-slate-400">
            <PackageOpen className="h-12 w-12 mb-3" />
            <p className="text-sm">{t('No ads in this category yet', 'এই ক্যাটাগরিতে এখনো বিজ্ঞাপন নেই')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {listings.map((l) => (
              <a
                key={l.id}
                href={`#/listing/${l.id}`}
                className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-hidden hover:shadow-md active:scale-[0.98] transition"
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
              </a>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
