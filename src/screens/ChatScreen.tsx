import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, Loader2, Ban, ImagePlus, Mic, Play, Square } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export interface ChatRoom {
  id: string;
  listing_id: string | null;
  listing_title: string;
  buyer_id: string;
  seller_id: string;
  blocked: boolean;
}

interface ChatMsg {
  id: string;
  sender_id: string;
  body: string;
  kind: string;
  image_url: string | null;
  voice_url: string | null;
  created_at: string;
}

export default function ChatScreen({ roomId }: { roomId: string }) {
  const { t } = useLang();
  const { user, profile } = useAuth();
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const mapMsg = (m: Pick<ChatMsg, 'id' | 'sender_id' | 'body' | 'created_at'> & Partial<ChatMsg>): ChatMsg => ({
    kind: 'text',
    image_url: null,
    voice_url: null,
    ...m,
  });

  useEffect(() => {
    (async () => {
      const { data: r } = await supabase.from('chat_rooms').select('*').eq('id', roomId).maybeSingle();
      setRoom(r ?? null);
      const { data: msgs } = await supabase
        .from('chat_messages')
        .select('id, sender_id, body, kind, image_url, voice_url, created_at')
        .eq('room_id', roomId)
        .order('created_at');
      setMessages((msgs ?? []).map((m) => mapMsg(m)));
      setLoading(false);
    })();
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;
    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          setMessages((prev) => (prev.some((x) => x.id === payload.new.id) ? prev : [...prev, mapMsg(payload.new as ChatMsg)]));
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const disabled = !!room?.blocked || !!profile?.is_blocked;

  const upload = async (file: Blob, name: string): Promise<string | null> => {
    if (!user) return null;
    const path = `${user.id}/${Date.now()}-${name}`;
    const { error } = await supabase.storage.from('chat-files').upload(path, file);
    if (error) return null;
    const { data } = supabase.storage.from('chat-files').getPublicUrl(path);
    return data.publicUrl;
  };

  const insertMsg = async (row: Partial<ChatMsg> & { room_id: string; sender_id: string; body: string }) => {
    const { error } = await supabase.from('chat_messages').insert(row);
    return !error;
  };

  const send = async () => {
    const body = draft.trim();
    if (!body || !user || disabled) return;
    setDraft('');
    const ok = await insertMsg({ room_id: roomId, sender_id: user.id, body, kind: 'text' });
    if (!ok) setDraft(body);
  };

  const sendPhoto = async (file: File) => {
    if (!user || disabled) return;
    setSending(true);
    const url = await upload(file, file.name || 'photo.jpg');
    if (url) await insertMsg({ room_id: roomId, sender_id: user.id, body: '', kind: 'image', image_url: url });
    setSending(false);
  };

  const startRecording = async () => {
    if (!user || disabled || recording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        setSending(true);
        const url = await upload(blob, 'voice.webm');
        if (url) await insertMsg({ room_id: roomId, sender_id: user.id, body: '', kind: 'voice', voice_url: url });
        setSending(false);
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      // microphone unavailable
    }
  };

  const stopRecording = () => {
    recRef.current?.stop();
    recRef.current = null;
    setRecording(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-sky-600" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-slate-100">
        <header className="bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white flex items-center gap-3">
          <a href="#/" aria-label={t('Back', 'ফিরে যান')}><ArrowLeft className="h-5 w-5" /></a>
          <h1 className="font-semibold">{t('Chat', 'চ্যাট')}</h1>
        </header>
        <p className="py-16 text-center text-sm text-slate-500">{t('Chat not found.', 'চ্যাট পাওয়া যায়নি।')}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-gradient-to-r from-sky-700 to-sky-600 px-4 py-3 text-white shadow">
        <div className="flex items-center gap-3">
          <a href="#/chats" aria-label={t('Back', 'ফিরে যান')} className="rounded-xl p-2 hover:bg-white/15 transition">
            <ArrowLeft className="h-5 w-5" />
          </a>
          <div className="min-w-0">
            <h1 className="font-semibold truncate">{room.listing_title || t('Chat', 'চ্যাট')}</h1>
          </div>
        </div>
        {room.blocked && (
          <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-red-500/20 px-3 py-1.5 text-xs text-red-100">
            <Ban className="h-3.5 w-3.5" />
            {t('This chat has been blocked by the admin.', 'এই চ্যাটটি অ্যাডমিন দ্বারা ব্লক করা হয়েছে।')}
          </p>
        )}
      </header>

      <div className="flex-1 space-y-2 px-4 py-4">
        {messages.map((m) => {
          const mine = m.sender_id === user?.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm overflow-hidden ${
                  mine ? 'bg-sky-600 text-white rounded-br-sm' : 'bg-white text-slate-800 rounded-bl-sm'
                }`}
              >
                {m.kind === 'image' && m.image_url && (
                  <img src={m.image_url} alt="" className="max-h-56 rounded-xl mb-1" />
                )}
                {m.kind === 'voice' && m.voice_url && (
                  <audio controls src={m.voice_url} className="max-w-[220px] h-10" />
                )}
                {m.kind === 'text' && <p className="whitespace-pre-line break-words">{m.body}</p>}
                <p className={`mt-1 text-[10px] ${mine ? 'text-sky-200' : 'text-slate-400'}`}>
                  {new Date(m.created_at).toLocaleTimeString(lang_time(t), { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-400">
            {t('No messages yet. Say hello!', 'এখনো কোনো বার্তা নেই। শুভেচ্ছা জানান!')}
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 bg-white border-t border-slate-200 p-3">
        {recording ? (
          <div className="flex items-center gap-3">
            <span className="flex-1 flex items-center gap-2 text-sm text-red-600 font-medium px-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
              {t('Recording... release to send', 'রেকর্ড হচ্ছে... পাঠাতে ছেড়ে দিন')}
            </span>
            <button onClick={stopRecording} aria-label={t('Stop', 'থামান')} className="rounded-full bg-red-600 p-3 text-white hover:bg-red-700 transition">
              <Square className="h-4 w-4" />
            </button>
          </div>
        ) : disabled ? (
          <p className="text-center text-xs text-slate-500 py-2">
            {profile?.is_blocked
              ? t('Your account is blocked. You cannot send messages.', 'আপনার একাউন্ট ব্লক করা হয়েছে। আপনি বার্তা পাঠাতে পারবেন না।')
              : t('Sending is disabled in this chat.', 'এই চ্যাটে বার্তা পাঠানো বন্ধ।')}
          </p>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              aria-label={t('Send photo', 'ছবি পাঠান')}
              className="shrink-0 rounded-full bg-slate-100 p-3 text-slate-600 hover:bg-slate-200 active:scale-95 transition"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) sendPhoto(f);
              }}
            />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder={t('Type a message...', 'বার্তা লিখুন...')}
              className="flex-1 rounded-full border border-slate-300 px-4 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-sky-400"
            />
            {draft.trim() ? (
              <button
                onClick={send}
                aria-label={t('Send', 'পাঠান')}
                className="rounded-full bg-sky-600 p-3 text-white hover:bg-sky-700 active:scale-95 transition"
              >
                <Send className="h-4 w-4" />
              </button>
            ) : (
              <button
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onTouchStart={(e) => { e.preventDefault(); startRecording(); }}
                onTouchEnd={(e) => { e.preventDefault(); stopRecording(); }}
                aria-label={t('Hold to record voice', 'ভয়েস রেকর্ড করতে চাপ ধরে রাখুন')}
                title={t('Hold to record', 'রেকর্ড করতে চাপ ধরে রাখুন')}
                className="shrink-0 rounded-full bg-sky-600 p-3 text-white hover:bg-sky-700 active:scale-95 transition"
              >
                <Mic className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function lang_time(t: (en: string, bn: string) => string) {
  return t('en-BD', 'bn-BD');
}
