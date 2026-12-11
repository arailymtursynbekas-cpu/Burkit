import { WifiOff } from 'lucide-react';
import { Lang } from '../data/centerData';
import { useOnlineStatus } from '../hooks/usePWAInstall';

interface OfflineIndicatorProps {
  lang: Lang;
}

export function OfflineIndicator({ lang }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-[#0D2B4E] px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" />
      <span>
        {lang === 'ru'
          ? 'Офлайн-режим — приложение работает без интернета'
          : 'Офлайн-режим — қолданба интернетсіз жұмыс істейді'}
      </span>
    </div>
  );
}
