import {Download, Share, Smartphone, X} from 'lucide-react';
import React, {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  onInstalledToast?: (msg: string) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onInstalledToast,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok && onInstalledToast) {
        onInstalledToast('홈 화면에 꽃자리가 추가되었습니다.');
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border border-[#DFD5C8] bg-[#FFFDF9] text-[#4C433D] hover:bg-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs font-medium' : 'px-4 py-2 text-sm font-medium'
        }`}
      >
        {isInstallable ? (
          <Download className="w-4 h-4 text-[#B56576]" />
        ) : (
          <Smartphone className="w-4 h-4 text-[#B56576]" />
        )}
        <span>{compact ? '앱 설치' : '홈 화면에 추가'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="홈 화면 설치 안내"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3A332E]/35 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#EAE2D7] p-6 pb-safe shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#DDD4C8] mx-auto mb-4" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-editorial text-lg font-bold text-[#3A332E]">
                  홈 화면에 꽃자리 담기
                </h3>
                <p className="mt-1 text-xs text-[#72675F]">
                  앱처럼 전체 화면으로 열고 오프라인에서도 사용할 수 있어요.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="닫기"
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#72675F] hover:bg-[#F4EFE6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 text-sm text-[#4C433D] leading-relaxed">
              {isIOS ? (
                <ol className="space-y-2.5 list-decimal list-inside">
                  <li>
                    Safari 하단(또는 상단)의{' '}
                    <span className="inline-flex items-center gap-1 font-medium text-[#3A332E]">
                      <Share className="w-3.5 h-3.5 text-[#B56576]" /> 공유
                    </span>{' '}
                    버튼을 눌러주세요.
                  </li>
                  <li>
                    메뉴를 아래로 내려 <strong className="font-semibold">홈 화면에 추가</strong>를 선택해주세요.
                  </li>
                  <li>
                    오른쪽 위의 <strong className="font-semibold">추가</strong>를 누르면 바탕화면에 꽃자리가 놓입니다.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 list-decimal list-inside">
                  <li>
                    브라우저 오른쪽 위의 <strong className="font-semibold">메뉴(⋮)</strong> 또는 주소창의 설치 아이콘을 눌러주세요.
                  </li>
                  <li>
                    <strong className="font-semibold">홈 화면에 추가</strong> 또는{' '}
                    <strong className="font-semibold">앱 설치</strong>를 선택해주세요.
                  </li>
                  <li>
                    설치 후에는 인터넷 연결 없이도 언제든 꽃을 피울 수 있어요.
                  </li>
                </ol>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-2xl bg-[#3A332E] text-[#FAF7F2] text-sm font-medium hover:bg-[#2B2521] transition-colors"
            >
              확인했어요
            </button>
          </div>
        </div>
      )}
    </>
  );
};
