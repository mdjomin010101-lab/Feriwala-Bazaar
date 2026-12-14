import { useEffect, useState } from 'react';
import {
  ArrowLeft, Loader2, ShieldCheck, CheckCircle2, XCircle, Ban, MessageCircle,
  Users, Tag, RefreshCw,
} from 'lucide-react';
import { supabase, Listing } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

type Tab = 'pending' | 'users' | 'chats';

interface UserRow {
  id: string;
  full_name: string | null;
  phone: string | null;
  is_admin: boolean;
  is_blocked: boolean;
}

interface RoomRow {
  id: string;
  listing_title: string;
  buyer_id: string;
  seller_id: string;
  blocked: boolean;
  chat_messages: { count: number }[] | null;
}

interface ChatPreview {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export default function AdminScreen() {
  const { t, lang } = useLang();
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('pending');
  const [pending, setPending] = useState<Listing[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [openRoom, setOpenRoom] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<ChatPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const loadAll = async () => {
    setLoading(true);
    const [p, u, r] = await Promise.all([
      supabase.from('listings').select('*, categories(name_en, name_bn), districts(name_en, name_bn), areas(name_en, name_bn)').eq('status', 'pending').order('created_at'),
      supabase.from('profiles').select('id, full_name, phone, is_admin, is_blocked').order('created_at'),
      supabase.from('chat_rooms').select('id, listing_title, buyer_id, seller_id, blocked, chat_messages(count)'),
    ]);
    setPending(p.data ?? []);
    setUsers(u.data ?? []);
    setRooms((r.data as unknown as RoomRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, []);

  const setListingStatus = async (id: string, status: 'active' | 'rejected') => {
    const { error } = await supabase.rpc('admin_set_listing_status', { p_listing_id: id, p_status: status });
    setNotice(error ? error.message : status === 'active' ? t('Ad approved and live.', 'বিজ্ঞাপন অনুমোদিত ও লাইভ।') : t('Ad rejected.', 'বিজ্ঞাপন বাতিল করা হয়েছে।'));
    loadAll();
  };

  const setUserBlock = async (id: string, blocked: boolean) => {
    const { error } = await supabase.rpc('admin_set_user_block', { p_user_id: id, p_blocked: blocked });
    setNotice(error ? error.message : blocked ? t('User blocked.', 'ব্যবহারকারী ব্লক করা হয়েছে।') : t('User unblocked.', 'ব্লক খোলা হয়েছে।'));
    loadAll();
  };

  const setChatBlock = async (id: string, blocked: boolean) => {
    const { error } = await supabase.rpc('admin_set_chat_block', { p_room_id: id, p_blocked: blocked });
    setNotice(error ? error.message : blocked ? t('Chat blocked.', 'চ্যাট ব্লক করা হয়েছে।') : t('Chat unblocked.', 'চ্যাট আনব্লক করা হয়েছে।'));
    loadAll();
  };

  const openChat = async (roomId: string) => {
    setOpenRoom(roomId);
    const { data } = await supabase
      .from('chat_messages')
      .select('id, sender_id, body, created_at')
      .eq('room_id', roomId)
      .order('created_at');
    setMsgs(data ?? []);
  };

  if (!profile?.is_admin) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        <header className="bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white flex items-center gap-3">
          <a href="#/" aria-label={t('Back', 'ফিরে যান')}><ArrowLeft className="h-5 w-5" /></a>
          <h1 className="font-semibold">{t('Admin panel', 'অ্যাডমিন প্যানেল')}</h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center text-slate-500">
          <ShieldCheck className="h-14 w-14 text-slate-300 mb-4" />
          <p className="text-sm max-w-xs">{t('Only the owner (admin) can open this panel.', 'শুধুমাত্র মালিক (অ্যাডমিন) এই প্যানেল খুলতে পারবেন।')}</p>
        </div>
      </div>
    );
  }

  const nameKey = lang === 'bn' ? 'name_bn' : 'name_en';
  const userName = (id: string) => {
    const u = users.find((x) => x.id === id);
    return u?.full_name || `${id.slice(0, 8)}…`;
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-slate-800 to-slate-700 px-4 py-3 text-white shadow">
        <a href="#/" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <h1 className="font-semibold">{t('Admin panel', 'অ্যাডমিন প্যানেল')}</h1>
        <button onClick={loadAll} aria-label={t('Refresh', 'রিফ্রেশ')} className="ml-auto rounded-xl p-2 hover:bg-white/15 transition">
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>

      <div className="mx-auto max-w-lg px-4 py-4">
        {notice && <p className="mb-3 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-800">{notice}</p>}

        <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-full bg-white p-1 shadow-sm">
          {([
            ['pending', Tag, t('Pending', 'অপেক্ষমাণ')],
            ['users', Users, t('Users', 'ব্যবহারকারী')],
            ['chats', MessageCircle, t('Chats', 'চ্যাট')],
          ] as const).map(([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${tab === key ? 'bg-slate-800 text-white' : 'text-slate-600'}`}
            >
              <Icon className="h-3.5 w-3.5" />{label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16 text-sky-600">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : tab === 'pending' ? (
          pending.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-slate-400">
              <CheckCircle2 className="h-12 w-12 mb-3" />
              <p className="text-sm">{t('No pending ads. All caught up!', 'কোনো অপেক্ষমাণ বিজ্ঞাপন নেই।')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pending.map((l) => (
                <div key={l.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {l.images?.[0] && <img src={l.images[0]} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <a href={`#/listing/${l.id}`} className="block truncate text-sm font-semibold text-slate-800">{l.title}</a>
                      <p className="text-sm font-bold text-orange-600">৳ {l.price.toLocaleString('en-BD')}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {[l.areas?.[nameKey], l.districts?.[nameKey]].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t('Nagad Transaction ID', 'নগদ ট্রানজেকশন আইডি')}</p>
                    <p className="mt-0.5 font-mono text-sm text-slate-800">{l.payment_txid || t('Not provided', 'দেওয়া হয়নি')}</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => setListingStatus(l.id, 'active')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2.5 text-sm font-semibold text-white hover:bg-green-700 transition"
                    >
                      <CheckCircle2 className="h-4 w-4" />{t('Approve', 'অনুমোদন')}
                    </button>
                    <button
                      onClick={() => setListingStatus(l.id, 'rejected')}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition"
                    >
                      <XCircle className="h-4 w-4" />{t('Reject', 'বাতিল')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : tab === 'users' ? (
          <div className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {u.full_name || t('Unnamed user', 'নামহীন ব্যবহারকারী')}
                    {u.is_admin && <span className="ml-2 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-white">ADMIN</span>}
                  </p>
                  <p className="text-xs text-slate-500">{u.phone || u.id.slice(0, 13) + '…'}</p>
                </div>
                {!u.is_admin && (
                  <button
                    onClick={() => setUserBlock(u.id, !u.is_blocked)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      u.is_blocked ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-red-50 text-red-600 hover:bg-red-100'
                    }`}
                  >
                    {u.is_blocked ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                    {u.is_blocked ? t('Unblock', 'আনব্লক') : t('Block', 'ব্লক')}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {rooms.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{r.listing_title || t('Chat', 'চ্যাট')}</p>
                    <p className="text-xs text-slate-500">
                      {userName(r.buyer_id)} → {userName(r.seller_id)} · {r.chat_messages?.[0]?.count ?? 0} {t('messages', 'বার্তা')}
                    </p>
                  </div>
                  <button onClick={() => openChat(r.id)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition">
                    {t('View', 'দেখুন')}
                  </button>
                  <button
                    onClick={() => setChatBlock(r.id, !r.blocked)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      r.blocked ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-red-50 text-red-600 hover:bg-red-100'
                    }`}
                  >
                    {r.blocked ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                    {r.blocked ? t('Unblock', 'আনব্লক') : t('Block', 'ব্লক')}
                  </button>
                </div>
                {openRoom === r.id && (
                  <div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">
                    {msgs.length === 0 && <p className="text-xs text-slate-400">{t('No messages.', 'কোনো বার্তা নেই।')}</p>}
                    {msgs.map((m) => (
                      <div key={m.id} className="text-sm">
                        <span className="font-semibold text-slate-700">{userName(m.sender_id)}: </span>
                        <span className="text-slate-600">{m.body}</span>
                        <span className="ml-2 text-[10px] text-slate-400">
                          {new Date(m.created_at).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
