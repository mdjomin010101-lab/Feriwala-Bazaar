import { useEffect, useState } from 'react';
import {
  ArrowLeft, Loader2, Trash2, Tag, ShoppingBag, Clock, CheckCircle2, XCircle, PackageOpen, Phone, MessageCircle,
} from 'lucide-react';
import { supabase, Listing } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

type Tab = 'buying' | 'selling';

const STATUS_BADGE: Record<string, { en: string; bn: string; cls: string }> = {
  active: { en: 'Live', bn: 'লাইভ', cls: 'bg-green-100 text-green-700' },
  pending: { en: 'Pending approval', bn: 'অনুমোদনের অপেক্ষায়', cls: 'bg-amber-100 text-amber-700' },
  rejected: { en: 'Rejected', bn: 'বাতিল', cls: 'bg-red-100 text-red-700' },
  sold: { en: 'Sold', bn: 'বিক্রি হয়েছে', cls: 'bg-slate-200 text-slate-600' },
  pending_payment: { en: 'Payment check', bn: 'পেমেন্ট যাচাই', cls: 'bg-amber-100 text-amber-700' },
};

export default function MyAdsScreen() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('selling');
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<Listing | null>(null);
  const [notice, setNotice] = useState('');

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('listings')
      .select('*, categories(name_en, name_bn), districts(name_en, name_bn), areas(name_en, name_bn)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setMyListings(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user]);

  const deleteAd = async () => {
    if (!confirmDelete) return;
    const { error } = await supabase.from('listings').delete().eq('id', confirmDelete.id);
    setNotice(error ? error.message : t('Ad deleted. You can now post a new one.', 'বিজ্ঞাপন মুছে ফেলা হয়েছে। এখন নতুন বিজ্ঞাপন দিতে পারেন।'));
    setConfirmDelete(null);
    if (!error) load();
  };

  const markSold = async (l: Listing) => {
    const { error } = await supabase.rpc('mark_listing_sold', { p_listing_id: l.id });
    if (error) setNotice(error.message);
    else setNotice(t('Marked as sold.', 'বিক্রি হিসেবে চিহ্নিত হয়েছে।'));
    load();
  };

  const nameKey = lang === 'bn' ? 'name_bn' : 'name_en';
  const priceStr = (n: number) => `৳ ${n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD')}`;

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/settings" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('My ads', 'আমার বিজ্ঞাপন')}</h1>
      </header>

      <div className="mx-auto max-w-lg px-4 py-4">
        {notice && (
          <p className="mb-3 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-800">{notice}</p>
        )}

        {loading ? (
          <div className="flex justify-center py-16 text-sky-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : myListings.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-slate-400">
            <PackageOpen className="h-12 w-12 mb-3" />
            <p className="text-sm">{t('You have not posted any ads yet.', 'আপনি এখনো কোনো বিজ্ঞাপন দেননি।')}</p>
            <a href="#/post" className="mt-4 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition">
              {t('Post an ad', 'বিজ্ঞাপন দিন')}
            </a>
          </div>
        ) : (
          <div className="space-y-3">
            {myListings.map((l) => {
              const badge = STATUS_BADGE[l.status];
              return (
                <div key={l.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {l.images?.[0] ? (
                        <img src={l.images[0]} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Tag className="h-6 w-6 text-slate-300" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <a href={`#/listing/${l.id}`} className="block truncate text-sm font-semibold text-slate-800 hover:text-sky-700">
                        {l.title}
                      </a>
                      <p className="text-sm font-bold text-orange-600">{priceStr(l.price)}</p>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                        {lang === 'bn' ? badge.bn : badge.en}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                    {l.status === 'active' && (
                      <button
                        onClick={() => markSold(l)}
                        className="flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 transition"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />{t('Mark sold', 'বিক্রি হয়েছে')}
                      </button>
                    )}
                    {l.status !== 'sold' && (
                      <button
                        onClick={() => setConfirmDelete(l)}
                        className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />{t('Delete', 'মুছুন')}
                      </button>
                    )}
                    {l.seller_phone && (
                      <>
                        <a href={`tel:${l.seller_phone}`} className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition">
                          <Phone className="h-3.5 w-3.5" />{t('Call', 'কল')}
                        </a>
                        <a href={`#/chats`} className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition">
                          <MessageCircle className="h-3.5 w-3.5" />{t('Chats', 'চ্যাট')}
                        </a>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6" onClick={() => setConfirmDelete(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 text-red-600">
              <XCircle className="h-5 w-5" />
              <h3 className="font-semibold">{t('Delete this ad?', 'এই বিজ্ঞাপন মুছবেন?')}</h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              {t(`"${confirmDelete.title}" will be removed permanently. You can post a new ad afterwards.`, `"${confirmDelete.title}" স্থায়ীভাবে মুছে যাবে। পরে নতুন বিজ্ঞাপন দিতে পারবেন।`)}
            </p>
            <div className="mt-5 flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                {t('Cancel', 'বাতিল')}
              </button>
              <button onClick={deleteAd} className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition">
                {t('Delete', 'মুছুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function HistoryScreen() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('selling');
  const [rows, setRows] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (!user) return;
      setLoading(true);
      if (tab === 'selling') {
        const { data } = await supabase
          .from('listings')
          .select('*, categories(name_en, name_bn), districts(name_en, name_bn), areas(name_en, name_bn)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        setRows(data ?? []);
      } else {
        const { data: rooms } = await supabase
          .from('chat_rooms')
          .select('listing_id')
          .eq('buyer_id', user.id);
        const ids = (rooms ?? []).map((r) => r.listing_id).filter((x): x is string => Boolean(x));
        if (ids.length === 0) {
          setRows([]);
        } else {
          const { data } = await supabase
            .from('listings')
            .select('*, categories(name_en, name_bn), districts(name_en, name_bn), areas(name_en, name_bn)')
            .in('id', ids)
            .order('created_at', { ascending: false });
          setRows(data ?? []);
        }
      }
      setLoading(false);
    })();
  }, [user, tab]);

  const nameKey = lang === 'bn' ? 'name_bn' : 'name_en';

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/settings" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('History', 'ইতিহাস')}</h1>
      </header>

      <div className="mx-auto max-w-lg px-4 py-4">
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-full bg-white p-1 shadow-sm">
          {([['selling', 'Ads I sold', 'আমার বিক্রি করা'], ['buying', 'Ads I contacted', 'যোগাযোগ করা বিজ্ঞাপন']] as const).map(([key, en, bn]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-full py-2 text-xs font-semibold transition ${tab === key ? 'bg-sky-600 text-white' : 'text-slate-600'}`}
            >
              {t(en, bn)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16 text-sky-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-slate-400">
            {tab === 'selling' ? <ShoppingBag className="h-12 w-12 mb-3" /> : <Clock className="h-12 w-12 mb-3" />}
            <p className="text-sm">{t('Nothing here yet.', 'এখনো কিছু নেই।')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((l) => (
              <a key={l.id} href={`#/listing/${l.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm hover:shadow-md transition">
                <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {l.images?.[0] ? <img src={l.images[0]} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{l.title}</p>
                  <p className="text-xs text-slate-500">
                    {l.districts?.[nameKey]} · {new Date(l.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-BD', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                <p className="text-sm font-bold text-orange-600">৳ {l.price.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD')}</p>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
