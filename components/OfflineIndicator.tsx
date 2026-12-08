import {WifiOff} from 'lucide-react';
import React from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-3 left-3 z-[65] flex items-center gap-1.5 rounded-full bg-amber-500/95 border-2 border-white px-3 py-1.5 text-xs font-extrabold text-white shadow-lg pointer-events-none">
      <WifiOff size={14} className="shrink-0" />
      <span>Offline Mode — Playing from cache</span>
    </div>
  );
};
