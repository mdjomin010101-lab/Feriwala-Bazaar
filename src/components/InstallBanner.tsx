import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useLang } from '@/lib/i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallBanner() {
  const { t } = useLang();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!installEvent || dismissed) return null;

  const install = async () => {
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 p-3 sm:p-4">
      <div className="mx-auto max-w-xl flex items-center gap-3 rounded-2xl bg-sky-900 text-white px-4 py-3 shadow-2xl">
        <Download className="h-5 w-5 shrink-0 text-sky-300" />
        <p className="text-sm flex-1">{t('Install Feriwala Bazaar on your phone', 'আপনার ফোনে ফেরিওয়ালা বাজার ইনস্টল করুন')}</p>
        <button
          onClick={install}
          className="shrink-0 rounded-full bg-orange-500 hover:bg-orange-600 active:scale-95 transition px-4 py-1.5 text-sm font-semibold"
        >
          {t('Install', 'ইনস্টল')}
        </button>
        <button onClick={() => setDismissed(true)} aria-label="Dismiss" className="shrink-0 p-1 text-sky-300 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
