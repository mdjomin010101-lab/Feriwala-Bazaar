import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, PackageOpen, MapPin, Phone, MessageCircle, Clock, Tag } from 'lucide-react';
import { supabase, Listing } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export default function ListingDetailScreen({ id }: { id: string }) {
  const { lang, t } = useLang();
  const { user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [chatHref, setChatHref] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('listings')
        .select('*, categories(name_en, name_bn), districts(name_en, name_bn), areas(name_en, name_bn)')
        .eq('id', id)
        .maybeSingle();
      setListing(data ?? null);
      setLoading(false);
      setChatHref(null);
      if (data && user && user.id !== data.user_id) {
        (async () => {
          const { data: existing } = await supabase
            .from('chat_rooms')
            .select('id')
            .eq('listing_id', data.id)
            .eq('buyer_id', user.id)
            .maybeSingle();
          if (existing) {
            setChatHref(`#/chat/${existing.id}`);
          } else {
            const { data: room } = await supabase
              .from('chat_rooms')
              .insert({
                listing_id: data.id,
                listing_title: data.title,
                buyer_id: user.id,
                seller_id: data.user_id,
              })
              .select('id')
              .maybeSingle();
            if (room) setChatHref(`#/chat/${room.id}`);
          }
        })();
      }
    })();
  }, [id, user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        <header className="bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white flex items-center gap-3">
          <a href="#/" aria-label={t('Back', 'ফিরে যান')}><ArrowLeft className="h-5 w-5" /></a>
          <h1 className="font-semibold">{t('Listing', 'বিজ্ঞাপন')}</h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
          <PackageOpen className="h-12 w-12 mb-3" />
          <p className="text-sm">{t('This ad no longer exists.', 'এই বিজ্ঞাপনটি আর নেই।')}</p>
        </div>
      </div>
    );
  }

  const nameKey = lang === 'bn' ? 'name_bn' : 'name_en';
  const priceStr = `৳ ${listing.price.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD')}`;
  const location = [listing.areas?.[nameKey], listing.districts?.[nameKey]].filter(Boolean).join(', ');
  const images = listing.images?.length ? listing.images : [];

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold truncate">{listing.title}</h1>
      </header>

      {/* Photo gallery */}
      <div className="bg-white">
        <div className="aspect-video bg-slate-100 flex items-center justify-center">
          {images.length ? (
            <img src={images[activeImg]} alt={listing.title} className="h-full w-full object-cover" />
          ) : (
            <PackageOpen className="h-12 w-12 text-slate-300" />
          )}
        </div>
        {images.length > 1 && (
          <div className="flex gap-2 px-4 py-3 overflow-x-auto">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className={`h-14 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition ${i === activeImg ? 'border-sky-500' : 'border-transparent opacity-60'}`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mx-auto max-w-lg px-4 py-4 space-y-4">
        {/* Price + title card */}
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-2xl font-bold text-orange-600">{priceStr}</p>
          <h2 className="mt-1 text-base font-semibold text-slate-800">{listing.title}</h2>
          <div className="mt-3 space-y-1.5 text-sm text-slate-500">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-sky-600" />{location}
            </p>
            <p className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-sky-600" />
              {listing.categories ? (lang === 'bn' ? listing.categories.name_bn : listing.categories.name_en) : ''}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-sky-600" />
              {new Date(listing.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-BD', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Description */}
        {listing.description && (
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-800 mb-2">{t('Description', 'বিবরণ')}</h3>
            <p className="whitespace-pre-line text-sm text-slate-600 leading-relaxed">{listing.description}</p>
          </div>
        )}

        {/* Seller card */}
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-1">{t('Seller', 'বিক্রেতা')}</h3>
          <p className="text-sm text-slate-600">{listing.seller_name}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a
              href={`tel:${listing.seller_phone}`}
              className="flex items-center justify-center gap-2 rounded-xl bg-green-600 py-2.5 text-sm font-medium text-white hover:bg-green-700 active:scale-[0.98] transition"
            >
              <Phone className="h-4 w-4" />{t('Call', 'কল করুন')}
            </a>
            {user && user.id !== listing.user_id ? (
              <a
                href={chatHref ?? '#/chats'}
                className="flex items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-sm font-medium text-white hover:bg-sky-700 active:scale-[0.98] transition"
              >
                <MessageCircle className="h-4 w-4" />{chatHref ? t('Chat', 'চ্যাট') : t('Start chat', 'চ্যাট শুরু করুন')}
              </a>
            ) : (
              <a
                href={`sms:${listing.seller_phone}`}
                className="flex items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-sm font-medium text-white hover:bg-sky-700 active:scale-[0.98] transition"
              >
                <MessageCircle className="h-4 w-4" />{t('SMS', 'এসএমএস')}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
