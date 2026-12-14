import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, MessageCircle, Ban } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

interface RoomRow {
  id: string;
  listing_title: string;
  buyer_id: string;
  seller_id: string;
  blocked: boolean;
  created_at: string;
}

export default function ChatsListScreen() {
  const { t } = useLang();
  const { user } = useAuth();
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('chat_rooms')
        .select('id, listing_title, buyer_id, seller_id, blocked, created_at')
        .order('created_at', { ascending: false });
      setRooms(data ?? []);
      setLoading(false);
    })();
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <a href="#/" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('My Chats', 'আমার চ্যাট')}</h1>
      </header>

      <div className="mx-auto max-w-lg px-4 py-4">
        {loading ? (
          <div className="flex justify-center py-16 text-sky-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-slate-400">
            <MessageCircle className="h-12 w-12 mb-3" />
            <p className="text-sm">{t('No chats yet. Open an ad and message the seller.', 'এখনো চ্যাট নেই। কোনো বিজ্ঞাপন খুলে বিক্রেতাকে মেসেজ করুন।')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {rooms.map((r) => (
              <a
                key={r.id}
                href={`#/chat/${r.id}`}
                className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm hover:shadow-md transition"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">
                    {r.listing_title || t('Chat', 'চ্যাট')}
                  </span>
                  <span className="block text-xs text-slate-400">
                    {new Date(r.created_at).toLocaleDateString(t('en-BD', 'bn-BD'), { day: 'numeric', month: 'short' })}
                  </span>
                </span>
                {r.blocked && <Ban className="h-4 w-4 shrink-0 text-red-400" />}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
