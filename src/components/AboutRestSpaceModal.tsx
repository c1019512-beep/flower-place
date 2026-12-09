import {HeartHandshake, ShieldCheck, Trash2, X} from 'lucide-react';
import React, {useState} from 'react';
import {PWAInstallButton} from './PWAInstallButton';

interface AboutRestSpaceModalProps {
  isOpen: boolean;
  savedCount: number;
  onClearAllData: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const AboutRestSpaceModal: React.FC<AboutRestSpaceModalProps> = ({
  isOpen,
  savedCount,
  onClearAllData,
  onClose,
  onNotify,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="꽃자리 안내 및 개인정보 관리"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3A332E]/35 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => {
        setConfirmClear(false);
        onClose();
      }}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#EAE2D7] p-6 pb-safe shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#DDD4C8] mx-auto mb-4" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[#3A332E]">
              꽃자리 · 일상 속 마음 쉼터
            </h2>
            <p className="mt-1 text-xs text-[#72675F]">
              마음이 머문 자리에 꽃이 피어납니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmClear(false);
              onClose();
            }}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#72675F] hover:bg-[#F4EFE6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm text-[#4C433D] leading-relaxed">
          {/* Mental wellness disclaimer */}
          <div className="rounded-2xl bg-[#FAF7F2] border border-[#EAE2D7] p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#3A332E] text-sm">
              <HeartHandshake className="w-4 h-4 text-[#B56576] shrink-0" />
              <span>마음 쉼터 안내</span>
            </div>
            <p className="text-xs sm:text-sm text-[#5E544D] leading-relaxed">
              꽃자리는 전문적인 심리 치료나 의학적 진단을 대신하지 않으며, 지친 하루 속에서 잠시 숨을 고르고 마음을 돌보는 일상 속 쉼터입니다. 깊은 어려움이 지속될 때는 전문 상담 기관이나 의료진의 도움을 받으시길 권해드립니다.
            </p>
          </div>

          {/* Privacy & LocalStorage */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#3A332E] text-sm">
              <ShieldCheck className="w-4 h-4 text-[#6D9E8D] shrink-0" />
              <span>개인정보 보호 및 기기 저장</span>
            </div>
            <p className="text-xs sm:text-sm text-[#5E544D] leading-relaxed">
              꽃자리는 회원가입, 광고, 강제 알림, 출석 경쟁이 없습니다. 어떠한 개인정보도 수집하거나 외부 서버로 전송하지 않으며, 모든 꽃밭과 메모는 현재 기기의 브라우저 저장소(localStorage)에만 보관됩니다.
            </p>
          </div>

          {/* PWA install area */}
          <div className="pt-4 border-t border-[#EFE8DE] flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#3A332E]">스마트폰 홈 화면 설치</p>
              <p className="text-xs text-[#72675F] mt-0.5">
                PWA 앱으로 추가해 오프라인에서도 열어보세요.
              </p>
            </div>
            <PWAInstallButton onInstalledToast={onNotify} />
          </div>

          {/* Clear all localStorage data */}
          <div className="pt-4 border-t border-[#EFE8DE]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#3A332E]">저장된 기록 관리</p>
                <p className="text-xs text-[#72675F] mt-0.5 tabular-nums">
                  현재 이 기기에 저장된 마음 정원 {savedCount}곳
                </p>
              </div>
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="min-h-[40px] px-3.5 rounded-xl border border-[#E5C9CE] text-xs font-medium text-[#9E4958] hover:bg-[#FBF0F2] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>모든 기록 삭제</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                      onClose();
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#B55464] text-white text-xs font-medium hover:bg-[#9C4453] transition-colors whitespace-nowrap shrink-0"
                  >
                    전체 삭제 확인
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[40px] px-3 rounded-xl text-xs text-[#72675F] hover:bg-[#F4EFE6] transition-colors whitespace-nowrap shrink-0"
                  >
                    취소
                  </button>
                </div>
              )}
            </div>
            {confirmClear && (
              <p className="mt-2 text-xs text-[#9E4958]">
                현재 캔버스와 월별 보관함의 모든 기록이 기기에서 영구적으로 지워집니다.
              </p>
            )}
          </div>

          {/* Credit footer */}
          <div className="pt-4 border-t border-[#EFE8DE] flex items-center justify-between text-xs text-[#8A7E75]">
            <span>꽃자리 (Flower Place)</span>
            <span>제작: 최지은</span>
          </div>
        </div>
      </div>
    </div>
  );
};
