import {WifiOff} from 'lucide-react';
import React, {useEffect, useState} from 'react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-4 z-40 flex items-center gap-2 rounded-2xl bg-[#3A332E]/92 px-4 py-2.5 text-xs text-[#FAF7F2] shadow-lg backdrop-blur-sm"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F4C3A2] shrink-0" />
      <span>오프라인 상태입니다 · 저장된 기기 기록은 그대로 사용할 수 있어요</span>
    </div>
  );
};
